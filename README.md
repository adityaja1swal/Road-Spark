# Road-Spark 

**Road-Spark** is a project by **Team Nano Sparks** that explores how we can make our roads smarter and more sustainable. We built this web app to demonstrate different ways to harvest kinetic energy from moving traffic and use it to power everyday city infrastructure.

## About

Road-Spark is an interactive 3D learning platform. Instead of just reading about sustainable technology, we wanted people option to *see* it in action. We've created immersive simulations that show exactly how future road technologies; like energy-generating speed bumps or wireless charging lanes; could work in the real world.

The goal is simple: show how we can turn everyday traffic into clean, renewable energy.

## Team Nano Sparks

*   **Jatin Sharma** - Project Lead
*   **Adityaa Jaiswal** - Research Engineer
*   **Dhruv Adhikari** - Systems Architect
*   **Rahul Singh** - Hardware Lead

## The Simulations

We've built five core simulations to demonstrate these concepts. You can interact with each one to see the physics behind it:

1.  **Windmill Generation** 
    *   **The Idea**: Vertical windmills placed on road dividers.
    *   **How it works**: When cars drive by, they create a draft (slipstream). We use that "wasted" wind energy to spin turbines and generate electricity.

2.  **Piezoelectric Sensors** 
    *   **The Idea**: Special crystals hidden under the asphalt.
    *   **How it works**: These crystals generate an electric charge when squeezed. So, every time a heavy car drives over them, the pressure creates power.

3.  **Triboelectric Nanogenerators (TENG)** 
    *   **The Idea**: High-tech speed bumps.
    *   **How it works**: Uses contact electrification (static electricity principles). When a car compresses the layers in the bump, it generates power efficiently.

4.  **Wireless Charging Lanes** 
    *   **The Idea**: Charge your EV while you drive.
    *   **How it works**: Coils embedded in the road transfer power magnetically to the car above. It's like a giant wireless phone charger for your car.

5.  **Smart Street Lights** 
    *   **The Idea**: Lights that know when to turn on.
    *   **How it works**: Using sensors to detect exact light levels, ensuring street lights are only on when they absolutely need to be, running on the energy aggregated from the other systems.

## Tech Stack

We built this as a full-stack app using modern web tools:

### Frontend
*   **React** + **Vite** (fast and snappy)
*   **Three.js** (@react-three/fiber) for all the 3D scenes
*   **Tailwind CSS** for styling
*   **Framer Motion** for smooth UI animations
*   **Shadcn UI** for the component library

### Backend
*   **Node.js** & **Express** to handle the server side

## Getting Started

If you want to run this locally on your machine, here is how to do it:

### Prerequisites
You just need **Node.js** (v18+) and **npm** installed.

### Setup

1.  Clone the repo:
    ```bash
    git clone https://github.com/merxzexv/Road-Spark.git
    cd Road-Spark
    ```

2.  Install the dependencies:
    ```bash
    npm install
    ```

### Running integration

To start the dev server (this runs both the client and backend):

```bash
npm run dev
```

Open up `http://localhost:5000` in your browser and you're good to go!

### Production Build

If you need to build the project for deployment:

```bash
npm run build
npm run start
```

## Project Structure

Here's a quick look at how we organized the code:

*   `client/` - The React frontend.
    *   `src/components/` - All the 3D simulation code is here.
    *   `src/pages/` - The main views like Home and the details page.
*   `server/` - The Express backend.
    *   `routes.ts` - API definitions.
*   `shared/` - Types and schemas shared between front and back.

## License

MIT License. Feel free to use this for your own learning!
