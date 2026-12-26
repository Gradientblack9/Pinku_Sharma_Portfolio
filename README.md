# Pinku Sharma

[View the live portfolio](https://pinku-sharma-portfolio.vercel.app/)

I’m a computer science student in New Delhi building AI agents and multilingual apps. The site features OpenCrewBot 2.0, Voice RAG, Signal Stack and Sentinel, plus six more projects.

## Explore the site

Move the pointer over the meadow to bend the grass or tap the lawn to scatter petals. Select either computer to open PinkuOS, browse the portfolio or draw in Pixel Paint. The pause button stops the animation, and the site respects the system’s reduced motion preference.

Select a featured project to read about the implementation and open its source code or demo. Choose a floppy disk in Skills to see the tools I used on a particular project. Press Escape to close a project or go back to the desktop.

## Run locally

Serve the repository root with any static web server. For example, with Node.js installed, run `npx serve .`. There’s no build step and the site uses no API keys.

## Update the portfolio

- Edit project summaries, details, links and contact information in `index.html`. Each featured project has a template for the detail dialog.
- Certification links in the main section also appear inside PinkuOS. The earlier training list is separate from the credentials with public verification pages.
- Edit typography, theme colors, responsive layouts and CSS motion in `style.css`.
- The navigation, project dialogs, New Delhi clock and copy button live in `main.js`. Edit the grass, clouds, butterflies and computer face in `meadow.js`.
- The skill filters, desktop and pixel editor live in `desktop.js`. Artwork is saved locally in the visitor’s browser only for the current page session unless they download it.
- Original pixel illustrations are in `assets/`. Fraunces, Jersey 10, Geist and Geist Mono are bundled with their SIL Open Font Licenses in `assets/fonts/`.
