# Car Savari — Source code

This archive contains the source of the published version (commit 7bdf0aef4dc5c5e7a9c17f1a82e001e16177bd58).

## Run locally

Install Node.js 22 or newer, extract the ZIP, open a terminal in the Car-Savari folder, and run:

    npm ci
    npm run dev

Open the local URL printed by Vite. For production output:

    npm run build

The generated files will be in the dist folder.

## Project structure

- src/ — React and TypeScript application, 360-degree viewer, rendering, and styling.
- public/cinema/ — 3D assets, textures, images, Draco decoder and model license notices.
- public/tour/ — Existing Ferrari cinematic sequence.
- package.json and package-lock.json — Dependency information.
- .openai/hosting.json — Original ChatGPT Site configuration. Remove or replace this file for a separate hosting project.

The showroom includes four separately selectable car models. The viewing request uses a placeholder email address; it does not reserve real appointments. Cabin imagery is illustrative, and the interactive 3D models are not fully photorealistic. Retain the asset credits and license notices when redistributing or publishing. The archive excludes Git history, credentials, node_modules and generated build output.


## Client website concept

Automotive showroom concept with four selectable cars and interactive 360-degree views.

Portfolio demonstration for prospective customers, not a commissioned or operational commercial service. Branding and integrations can be customized subject to asset licenses.

[Designer portfolio](https://my-portfolio-fkmb.vercel.app/)
