-- Public notes shown in the Notes app. Re-runnable: replaces notes with the same slug.
delete from public.notes
where public = true
  and slug in (
    'about-me', 'quick-links', 'mattos-devlog', 'dungeon-crawler',
    'rice-notes', 'now-playing', 'lab-rules', 'readme-for-recruiters'
  );

insert into public.notes (title, slug, emoji, category, public, created_at, content) values
(
  'about me', 'about-me', '👾', 'pinned', true, now(),
$md$# whoami

```
$ whoami
matt
$ cat /etc/role
hbo-ict student @ fontys, tilburg
$ uptime
building since 2024
```

hey. you've reached my desktop. it's not a real kde plasma session, it's a plasma-style desktop i built in react so you can poke around my projects without installing anything.

**by day:** java spring boot, next.js, react, postgresql, docker, github actions. the boring stack that ships.

**by night:** c and rust. kernels, procedural generation, compositors. the stuff that segfaults.

## how to use this place

- the launcher sits in the bottom-left corner (`alt + f1`)
- `alt + f2` opens krunner: type anything
- drag a window to a screen edge to tile it, to the top to maximize
- the keyboard icon in the tray shows every shortcut
- every project has a thread in **Messages**

start with **mattOS**. it's a real kernel, booting in your browser tab, right now.

> if something breaks, it's a feature. if it doesn't, it's also a feature.
$md$
),
(
  'quick links', 'quick-links', '🔗', 'pinned', true, now() - interval '1 minute',
$md$# quick links

```
$ ls ~/links
```

- **github** → [github.com/verdoxOP](https://github.com/verdoxOP)
- **mattOS** → [verdoxOP/mattOS](https://github.com/verdoxOP/mattOS)
- **this site** → [verdoxOP/matt-project-hub](https://github.com/verdoxOP/matt-project-hub)

## apps on this desktop

| app | what it is |
| --- | --- |
| mattOS | hobby x86_64 kernel, rust + c |
| Dungeon Crawler | rust dungeon generator → godot roguelike |
| Hyprland Inspector | tauri debugger for the hyprland compositor |
| CyberPet | a tauri desktop pet that lives in your bar |
| Terminal | `ls ~/Projects` lists my public repos live |
$md$
),
(
  'mattOS devlog', 'mattos-devlog', '🧠', 'today', true, now() - interval '2 hours',
$md$# mattOS // devlog

```
[    0.000000] mattOS booting...
[    0.000412] serial: com1 online
[    0.001337] kbd: irq1 handler installed
[    0.002048] shell: ready
```

mattOS is my hobby kernel. rust and c, no std, no safety net. it boots in a vm on my machine, and on this site it boots inside **qemu compiled to webassembly**. so yes, there's an emulated x86 cpu running in your browser tab right now, and my kernel is running on it.

## what it taught me

- the cpu does exactly what you tell it. that's the problem.
- a triple fault is the machine's way of saying "no" with zero explanation.
- serial output is the best debugger ever invented.

## latest patch

typing in the browser terminal goes over the serial port now. com1 interrupts, an escape-sequence parser, ansi cursor movement and colours in the console. small diff, huge difference.

## try it

double-click **mattOS** on the desktop and give it a few seconds to boot.
$md$
),
(
  'dungeon crawler', 'dungeon-crawler', '🗝️', 'yesterday', true, now() - interval '1 day',
$md$# dungeon crawler

> four weeks. two devs. infinite dungeons.

a duo school project. the generator is written in **rust** and spits out a dungeon layout. a **godot** roguelike reads that layout and turns it into something you can die in.

## the pipeline

```
seed ──▶ rust generator ──▶ json layout ──▶ godot ──▶ you, dying
```

## the web build

godot can export to the browser, but it can't run the rust binary there. so for the web version the generator ran ahead of time and baked **500 dungeons**. every run picks one. same generator, same rooms, no install.

before shipping it got a soak test: 200 seeds, every one checked for broken doors, enemies outside the map and missing rooms. zero failures.

open **Dungeon Crawler** from the launcher and see how far you get.
$md$
),
(
  'rice notes', 'rice-notes', '🖥️', '7', true, now() - interval '3 days',
$md$# rice notes

**CyberArch** is my linux rice: a **hyprland** setup built with ags.

this site runs **kde plasma** instead: a desktop anyone can use with a mouse, no keybinds to learn.

- **breeze dark** window decorations, with minimize, maximize and close where you expect them
- **quick tiling.** drag a window to the left or right edge for half the screen, to the top to maximize
- **four virtual desktops** in the panel pager, or `ctrl + f1..f4`
- **immersive mode** in the tray goes fullscreen, so the windows key works as meta

## hyprland inspector

a tauri app i wrote to watch the hyprland compositor live: windows, workspaces, events as they happen. the plasma desktop here speaks hyprctl to it, so open it next to a few other apps and watch it react.

## cyberpet

the little guy walking around your screen. he reacts to typing, music and idling, and hides when you maximize a window. right-click him.
$md$
),
(
  'now playing', 'now-playing', '🎧', '7', true, now() - interval '5 days',
$md$# now playing

the **Music** app has my actual playlists, pulled from my spotify:

- 🖤 **emo / post-hardcore.** pierce the veil, title fight, mineral, my chemical romance
- ⛓️ **heavy.** tool, deftones, pantera, avenged sevenfold, alice in chains
- 🎸 **alt rock.** incubus, audioslave, blink-182, red hot chili peppers
- 🌃 **night drive.** city pop, circa 40, jamiroquai, anime openings

30-second previews, no account needed. hit play, then go open mattOS. that's the intended experience.
$md$
),
(
  'lab rules', 'lab-rules', '📜', '30', true, now() - interval '12 days',
$md$# rules of the lab

1. ship it, then make it pretty.
2. if it compiles on the first try, something is wrong.
3. read the error message. all of it.
4. `git commit` early, `git push` often.
5. lowercase commit messages. no exceptions.
6. never trust user input. never trust yourself at 3am either.
7. a working demo beats a perfect plan.
8. when in doubt, print it to serial.
$md$
),
(
  'readme for recruiters', 'readme-for-recruiters', '📎', 'older', true, now() - interval '40 days',
$md$# readme for recruiters

ok, serious note.

i'm a third-year **hbo-ict** student at **fontys** in tilburg, with my internship coming up in **february 2027**.

**what i bring:**

- full-stack: java spring boot, next.js / react, postgresql
- devops: docker, github actions ci/cd
- systems: c and rust, from a hobby kernel up
- i finish things. everything on this desktop runs.

**what i'm looking for:** work where i get to go deep, from systems and embedded to backends that have to be fast and correct.

everything here is open source on [github.com/verdoxOP](https://github.com/verdoxOP). read the code, it's the best cv i have.
$md$
);
