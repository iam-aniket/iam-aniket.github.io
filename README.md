# Aniket's portfolio

My portfolio, told as the history of a universe. It starts with a single point of light. Scroll, and it grows into suns, galaxies, living things and finally a city.

**[Visit the site](https://aniket.is-a.bot)**

![My name above a planet at dawn, drawn with particles](docs/preview.jpg)

## The journey

| Section | What you see |
|---|---|
| Start | A point of light. Hold it and let go to start the Big Bang |
| About me | Two suns form, then my name appears over a planet at dawn |
| Expertise | Three galaxies, one for each skill area |
| Projects | A cell, a colony and a jellyfish, one for each project |
| Experience and contact | A city at night, with my work history and a way to reach me |

There is also a terminal at the end. Try `help`, `ignite` or `collapse`.

## How it works

Up to 102,400 particles are simulated on the graphics card. Each one has a position and a speed, and is pulled towards its place in the next shape. Scrolling changes the shape, and the particles fly there.

- **Phones** get a lighter version with 65,536 particles, drawn at the screen's full resolution.
- **Slower devices** drop to a lower quality automatically.
- **Visitors who prefer reduced motion**, and devices that can't run the 3D view, get a simple page with the same projects, skills and experience.

Built with React, Three.js, GSAP and Vite.

## Run it

You need Node.js 20.19 or later in the 20 series, or 22.12 or later.

```sh
npm install
npm run dev      # start the site at http://localhost:5173
npm run lint     # check the code
npm run build    # build for production into dist/
```

## Change the content

My details, skills, projects and experience are in [`src/data/portfolio.js`](src/data/portfolio.js). That file also sets the page title and the text shown in search results and link previews.

## Where things are

| Path | Contents |
|---|---|
| `src/data` | All personal content |
| `src/components` | Page sections, project details, contact form and terminal |
| `src/experience` | The particle simulation, shapes and visual effects |
| `src/hooks` | Links scrolling to the shapes and text animations |
