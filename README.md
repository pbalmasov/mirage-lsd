# Mirage LSD

Realtime AI video transformation powered by [Decart AI](https://decart.ai). Transform video streams in real-time using the Mirage v2 model with text prompts.

## Features

- 🎥 **Multiple Video Sources**: Support for sample videos, file uploads, and webcam input
- 🤖 **Real-time AI Processing**: Powered by Decart's Mirage v2 model
- ✨ **Prompt-driven**: Transform videos using natural language descriptions
- 📊 **Live Statistics**: Monitor FPS, bitrate, RTT, and processing time
- 🔒 **Secure**: API key authentication

## Prerequisites

- Node.js (v18 or higher recommended)
- A Decart AI API key ([get one here](https://decart.ai))

## Installation

1. Clone the repository:
```bash
git clone https://github.com/pbalmasov/mirage-lsd.git
cd mirage-lsd
```

2. Install dependencies:
```bash
npm install
```

3. Set up your environment (optional):
```bash
cp .env.example .env
```

## Development

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (or the next available port).

## Build

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Usage

1. **Enter API Key**: Input your Decart AI API key in the provided field
2. **Select Video Source**: 
   - Choose from a sample video
   - Upload your own video file
   - Use your webcam
3. **Enter Prompt**: Describe how you want to transform the video (e.g., "make it look like a watercolor painting")
4. **Connect**: Click the connect button to start streaming
5. **Monitor**: Watch the real-time transformation and check the statistics panel

## Configuration

The project uses Vite for development and building. Configuration can be modified in:
- `vite.config.ts`: Vite configuration
- `tsconfig.json`: TypeScript configuration

## Technologies

- **TypeScript**: Type-safe JavaScript
- **Vite**: Fast build tool and dev server
- **Decart AI SDK**: Real-time video processing
- **WebRTC**: Video streaming

## License

Private project.

## Author

Pavel Balmasov ([@pbalmasov](https://github.com/pbalmasov))
