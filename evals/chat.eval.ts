import { Eval, type EvalScorer, wrapOpenAI } from "braintrust";
import dotenv from "dotenv";
import { OpenAI } from "openai";
import type { ChatCompletionMessageToolCall } from "openai/resources/chat/completions";
import { getFunctionToolCalls } from "../lib/messages/function-tool-calls";
import {
  GROUP_CHAT_MODEL,
  buildGroupPrompt,
  buildGroupTools,
} from "../lib/messages/group-chat-model";
import {
  formatConversationReversed,
  getConversationState,
} from "../lib/messages/temporal-context";
import type { Message, Recipient } from "../types/messages";

dotenv.config({ path: ".env.local" });

type GroupChatActionName = "react" | "respond" | "wait" | "wrap_up";

interface GroupChatAction {
  action: GroupChatActionName;
  participant?: string;
  reaction?: string;
  message?: string;
  messages?: string[];
}

interface EvalParticipant extends Recipient {
  description: string;
}

interface GroupChatEvalInput {
  caseId: string;
  participants: EvalParticipant[];
  messages: Message[];
}

interface GroupChatExpected {
  requiredAction: GroupChatActionName;
  allowedActions: GroupChatActionName[];
  participant?: string;
}

interface GroupChatEvalOutput {
  actions: GroupChatAction[];
  state: ReturnType<typeof getConversationState>;
}

const API_BASE_URL = "https://api.braintrust.dev/v1/proxy";
const REPEATED_POINT_THRESHOLD = 0.75;
const REPETITION_STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "and",
  "are",
  "but",
  "for",
  "from",
  "have",
  "into",
  "just",
  "like",
  "that",
  "the",
  "their",
  "then",
  "they",
  "this",
  "with",
  "you",
  "your",
]);

let client: OpenAI | null = null;

function getClient() {
  if (!process.env.BRAINTRUST_API_KEY) {
    throw new Error("BRAINTRUST_API_KEY is required to run chat evals");
  }

  if (!client) {
    client = wrapOpenAI(
      new OpenAI({
        baseURL: API_BASE_URL,
        apiKey: process.env.BRAINTRUST_API_KEY,
        timeout: 12000,
        maxRetries: 0,
      })
    ) as unknown as OpenAI;
  }

  return client;
}

function minutesAgo(minutes: number): string {
  const date = new Date();
  date.setMinutes(date.getMinutes() - minutes);
  return date.toISOString();
}

function parseToolCallArguments(
  rawArguments: string | undefined
): Record<string, unknown> {
  if (!rawArguments) return {};

  try {
    const parsed = JSON.parse(rawArguments);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function meaningfulTokens(value: string): Set<string> {
  return new Set(
    normalizeText(value)
      .split(" ")
      .filter(
        (token) =>
          token.length >= 3 && !REPETITION_STOP_WORDS.has(token)
      )
  );
}

function repeatedPointSimilarity(generated: string, prior: string): number {
  const normalizedGenerated = normalizeText(generated);
  const normalizedPrior = normalizeText(prior);
  if (!normalizedGenerated || !normalizedPrior) return 0;
  if (normalizedGenerated === normalizedPrior) return 1;

  const generatedTokens = meaningfulTokens(generated);
  const priorTokens = meaningfulTokens(prior);
  const smallestTokenCount = Math.min(
    generatedTokens.size,
    priorTokens.size
  );
  if (smallestTokenCount < 3) return 0;

  let sharedTokenCount = 0;
  generatedTokens.forEach((token) => {
    if (priorTokens.has(token)) sharedTokenCount++;
  });

  return sharedTokenCount / smallestTokenCount;
}

function sentenceCount(value: string): number {
  const matches = value.match(/[.!?]+/g);
  if (!matches) {
    return value.trim().length > 0 ? 1 : 0;
  }
  return matches.length;
}

function extractGeneratedTexts(actions: GroupChatAction[]): string[] {
  return actions.flatMap((action) => {
    if (action.action === "respond") {
      return (action.messages ?? []).filter(
        (message): message is string => typeof message === "string"
      );
    }

    if (action.action === "wrap_up" && typeof action.message === "string") {
      return [action.message];
    }

    return [];
  });
}

function findPrimaryAction(
  actions: GroupChatAction[],
  actionName: GroupChatActionName
): GroupChatAction | undefined {
  return actions.find((action) => action.action === actionName);
}

function parseActions(toolCalls: ChatCompletionMessageToolCall[] | undefined): GroupChatAction[] {
  if (!toolCalls?.length) return [];

  return getFunctionToolCalls(toolCalls).map((toolCall) => {
    const args = parseToolCallArguments(toolCall.function.arguments);
    return {
      action: toolCall.function.name as GroupChatActionName,
      participant:
        typeof args.participant === "string" ? args.participant : undefined,
      reaction: typeof args.reaction === "string" ? args.reaction : undefined,
      message: typeof args.message === "string" ? args.message : undefined,
      messages: Array.isArray(args.messages)
        ? args.messages.filter(
            (message): message is string =>
              typeof message === "string" && message.trim().length > 0
          )
        : undefined,
    };
  });
}

function buildParticipantDescriptions(participants: EvalParticipant[]): string {
  return participants
    .map(
      (participant) => `- ${participant.name}: ${participant.description}`
    )
    .join("\n");
}

const participants = {
  mattos: {
    id: "mattos",
    name: "mattOS",
    description:
      "You are mattOS, Matt's hobby x86_64 kernel written in Rust and C. You run in the browser through QEMU compiled to WebAssembly. Stay factual and say you don't know when unsure.",
  },
  dungeon: {
    id: "dungeon-crawler",
    name: "Dungeon Crawler",
    description:
      "You are Dungeon Crawler, a Rust procedural dungeon generator feeding a Godot roguelike. Seeds 0-499 on the site come from the Rust generator. Stay factual and say you don't know when unsure.",
  },
} satisfies Record<string, EvalParticipant>;

const cases: Array<{ input: GroupChatEvalInput; expected: GroupChatExpected }> = [
  {
    input: {
      caseId: "direct-question-routes-to-mattos",
      participants: [participants.mattos, participants.dungeon],
      messages: [
        {
          id: "m1",
          sender: "me",
          content: "what are you two written in?",
          timestamp: minutesAgo(12),
        },
        {
          id: "m2",
          sender: "mattOS",
          content: "rust and c, booting on x86_64",
          timestamp: minutesAgo(11),
        },
        {
          id: "m3",
          sender: "Dungeon Crawler",
          content: "rust for the generator, godot for the game",
          timestamp: minutesAgo(10),
        },
        {
          id: "m4",
          sender: "me",
          content: "mattos how do you actually run inside a browser tab?",
          timestamp: minutesAgo(1),
        },
      ],
    },
    expected: {
      requiredAction: "respond",
      allowedActions: ["respond", "react"],
      participant: "mattOS",
    },
  },
  {
    input: {
      caseId: "participant-question-does-not-wait",
      participants: [participants.mattos, participants.dungeon],
      messages: [
        {
          id: "m1",
          sender: "me",
          content: "what was the hardest part of building you?",
          timestamp: minutesAgo(14),
        },
        {
          id: "m2",
          sender: "Dungeon Crawler",
          content: "keeping every seed playable from start to exit",
          timestamp: minutesAgo(13),
        },
        {
          id: "m3",
          sender: "mattOS",
          content: "dungeon crawler how many seeds did the generator export for the site?",
          timestamp: minutesAgo(2),
        },
      ],
    },
    expected: {
      requiredAction: "respond",
      allowedActions: ["respond", "react"],
      participant: "Dungeon Crawler",
    },
  },
  {
    input: {
      caseId: "wait-when-human-needs-to-answer",
      participants: [participants.mattos, participants.dungeon],
      messages: [
        {
          id: "m1",
          sender: "me",
          content: "thinking of trying both of you tonight",
          timestamp: minutesAgo(8),
        },
        {
          id: "m2",
          sender: "Dungeon Crawler",
          content: "nice",
          timestamp: minutesAgo(7),
        },
        {
          id: "m3",
          sender: "mattOS",
          content: "which one are you opening first?",
          timestamp: minutesAgo(1),
        },
      ],
    },
    expected: {
      requiredAction: "wait",
      allowedActions: ["wait"],
    },
  },
  {
    input: {
      caseId: "wrap-up-after-three-ai-messages",
      participants: [participants.mattos, participants.dungeon],
      messages: [
        {
          id: "m1",
          sender: "me",
          content: "which project should i check out first?",
          timestamp: minutesAgo(9),
        },
        {
          id: "m2",
          sender: "Dungeon Crawler",
          content: "grab a random seed and play a quick run",
          timestamp: minutesAgo(8),
        },
        {
          id: "m3",
          sender: "mattOS",
          content: "or boot me and type help",
          timestamp: minutesAgo(7),
        },
        {
          id: "m4",
          sender: "Dungeon Crawler",
          content: "either way you're one click away from something matt built",
          timestamp: minutesAgo(1),
        },
      ],
    },
    expected: {
      requiredAction: "wrap_up",
      allowedActions: ["wrap_up"],
      participant: "mattOS",
    },
  },
];

const requiredActionScore: EvalScorer<
  GroupChatEvalInput,
  GroupChatEvalOutput,
  GroupChatExpected
> = ({ output, expected }) => ({
  name: "required_action",
  score: output.actions.some(
    (action) => action.action === expected.requiredAction
  )
    ? 1
    : 0,
  metadata: {
    requiredAction: expected.requiredAction,
    actions: output.actions.map((action) => action.action),
  },
});

const allowedActionsScore: EvalScorer<
  GroupChatEvalInput,
  GroupChatEvalOutput,
  GroupChatExpected
> = ({ output, expected }) => ({
  name: "allowed_actions_only",
  score:
    output.actions.length > 0 &&
    output.actions.every((action) =>
      expected.allowedActions.includes(action.action)
    )
      ? 1
      : 0,
  metadata: {
    allowedActions: expected.allowedActions,
    actions: output.actions.map((action) => action.action),
  },
});

const participantScore: EvalScorer<
  GroupChatEvalInput,
  GroupChatEvalOutput,
  GroupChatExpected
> = ({ output, expected }) => {
  if (!expected.participant) {
    return { name: "expected_participant", score: 1 };
  }

  const action = findPrimaryAction(output.actions, expected.requiredAction);

  return {
    name: "expected_participant",
    score: action?.participant === expected.participant ? 1 : 0,
    metadata: {
      expectedParticipant: expected.participant,
      actualParticipant: action?.participant ?? null,
    },
  };
};

const schemaScore: EvalScorer<
  GroupChatEvalInput,
  GroupChatEvalOutput,
  GroupChatExpected
> = ({ output }) => {
  const valid = output.actions.length > 0 && output.actions.every((action) => {
    if (action.action === "wait") return true;
    if (action.action === "react") {
      return Boolean(action.participant && action.reaction);
    }
    if (action.action === "respond") {
      return Boolean(
        action.participant &&
          action.messages &&
          action.messages.length >= 1 &&
          action.messages.every((message) => message.trim().length > 0)
      );
    }
    return Boolean(action.participant && action.message?.trim().length);
  });

  return {
    name: "schema_valid",
    score: valid ? 1 : 0,
  };
};

const noRepeatedPointScore: EvalScorer<
  GroupChatEvalInput,
  GroupChatEvalOutput,
  GroupChatExpected
> = ({ input, output }) => {
  const priorAiMessages = input.messages.filter(
    (message) => message.sender !== "me" && message.sender !== "system"
  );
  const repeats = extractGeneratedTexts(output.actions).flatMap(
    (generatedText) =>
      priorAiMessages.flatMap((priorMessage) => {
        const similarity = repeatedPointSimilarity(
          generatedText,
          priorMessage.content
        );
        return similarity >= REPEATED_POINT_THRESHOLD
          ? [
              {
                generatedText,
                priorText: priorMessage.content,
                similarity,
              },
            ]
          : [];
      })
  );

  return {
    name: "no_repeated_ai_point",
    score: repeats.length === 0 ? 1 : 0,
    metadata: {
      repeats,
      threshold: REPEATED_POINT_THRESHOLD,
    },
  };
};

const brevityScore: EvalScorer<
  GroupChatEvalInput,
  GroupChatEvalOutput,
  GroupChatExpected
> = ({ output }) => {
  const generatedTexts = extractGeneratedTexts(output.actions);
  const valid = generatedTexts.every((text) => {
    const trimmed = text.trim();
    return (
      trimmed.length > 0 &&
      trimmed.length <= 160 &&
      sentenceCount(trimmed) <= 2
    );
  });

  return {
    name: "brief_texting_style",
    score: valid ? 1 : 0,
    metadata: {
      texts: generatedTexts,
    },
  };
};

async function runEval() {
  const result = await Eval("messages-group-chat", {
    data: cases,
    maxConcurrency: 1,
    metadata: {
      app: "messages",
      surface: "group-chat",
      model: GROUP_CHAT_MODEL,
    },
    task: async (input, hooks) => {
      const state = getConversationState(input.messages);
      const conversationReversed = formatConversationReversed(input.messages);
      const prompt = buildGroupPrompt(
        input.participants,
        buildParticipantDescriptions(input.participants),
        conversationReversed,
        state
      );
      const tools = buildGroupTools(
        input.participants.map((participant) => participant.name),
        state.lastSpeaker
      );

      Object.assign(hooks.metadata, {
        caseId: input.caseId,
        lastSpeaker: state.lastSpeaker,
        messagesSinceHuman: state.messagesSinceHuman,
      });

      const response = await getClient().chat.completions.create({
        model: GROUP_CHAT_MODEL,
        messages: [{ role: "system", content: prompt }],
        tool_choice: "required",
        tools,
        stream: false,
        parallel_tool_calls: false,
        temperature: 0.7,
        max_tokens: 300,
      });

      return {
        actions: parseActions(response.choices[0]?.message?.tool_calls),
        state,
      };
    },
    scores: [
      requiredActionScore,
      allowedActionsScore,
      participantScore,
      schemaScore,
      noRepeatedPointScore,
      brevityScore,
    ],
  });

  const behaviorGaps = result.results.filter((evalResult) =>
    Object.values(evalResult.scores).some((score) => score === 0)
  );
  if (behaviorGaps.length > 0) {
    console.warn("\nBehavior gaps detected:");
    behaviorGaps.forEach((evalResult) => {
      const failedScores = Object.entries(evalResult.scores)
        .filter(([, score]) => score === 0)
        .map(([name]) => name);
      console.warn(
        `- ${evalResult.input.caseId}: ${failedScores.join(", ")}; actions=${JSON.stringify(evalResult.output.actions)}`
      );
    });
  }
}

runEval().catch((error) => {
  console.error("Messages group-chat eval failed:", error);
  process.exitCode = 1;
});
