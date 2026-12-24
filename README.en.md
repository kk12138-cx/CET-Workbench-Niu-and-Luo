# CET-Workbench-Niu-and-Luo
> A repo from NZB and LSB.

**English** | [中文](./README.md)

> A Web-based English test preparation workbench for CET-4 and CET-6.
> Designed to help users systematically improve their English proficiency for the College English Test.

## 📖Introduction

**CET-Workbench** (also known as "nzb and lsb's rope") is a lightweight, web-based English learning tool. We understand the boredom and fragmentation of preparing for CET-4/6, so we aim to create a "one-stop" desktop-level workbench.

Whether you are memorizing vocabulary, doing past papers, or practicing writing, you can find the corresponding modules in this workbench to make your preparation more focused and efficient.

## 🚀 Second release: CET-4 study workbench

The Second version lives in [`CET-4/`](./CET-4/) and is a runnable, interactive web workbench for CET-4 preparation, with warm editorial typography on a [Glisse](https://github.com/0kzh/glisse) Liquid Glass interface and a responsive layout for desktop and mobile. The interface copy is in Chinese.

- **Included**: dashboard, 80-word flashcard / word bank / quiz, 3 listening exercises (browser speech synthesis), 3 reading passages, 3 writing prompts, 3 translation prompts, progress report with badges, settings and localStorage persistence.
- **Liquid Glass UI**: a detailed morning-colour wallpaper is genuinely refracted and dispersed by large panels, with dark-glass sidebar and audio player, glass progress bars and toasts. Buttons and options pull toward the pointer with a spring-back scale; cards stretch and bounce on press. The default is an almost clear "ultra" level; Settings offers four transparency levels (ultra / clear / standard / rich).
- **All learning content is original**, not copied from past papers. A demo progress state is preloaded so the workbench looks complete on first open; it can be reset in Settings.
- **Easiest — offline single file (no server, no network)**: double-click [`CET-4/离线版/index.html`](./CET-4/离线版/index.html) and open it in Edge or Chrome. The page, scripts and fonts are all inlined in one HTML file; learning data stays in the browser's localStorage.
- **Development / tests / deployment**:

  ```bash
  cd CET-4
  npm install
  npm run dev
  ```

  Then open <http://127.0.0.1:5173>.

See **[CET-4/README.md](./CET-4/README.md)** for features, design notes, project structure, tests and known limitations (Chinese).

## 📄 License

This project is licensed under the [MIT License](./LICENSE). You are free to use, modify, distribute and commercialize it; please keep the copyright and license notices. Third-party dependencies and fonts remain under their respective licenses.
