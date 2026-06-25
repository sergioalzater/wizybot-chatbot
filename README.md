<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

# Wizybot Chatbot API — Technical Test

A NestJS chatbot API that supports **multiple LLM providers** (Google Gemini and OpenAI ChatGPT) with **auto-detection** based on environment variables. The chatbot can search for products and convert currencies using Function Calling / Tool Use.

---

## 🚀 Features

- 🔀 **Multi-provider LLM**: Supports **Google Gemini** and **OpenAI ChatGPT**
- 🤖 **Auto-detection**: Automatically selects the provider based on available API keys
- 🔧 **Tool Use / Function Calling**: `searchProducts` and `convertCurrencies`
- 📄 **Swagger UI**: Auto-generated API documentation
- ⚙️ **Configurable models**: Override the default model per provider via env vars

---

## 📋 Prerequisites

- Node.js v16 or higher
- npm or yarn
- At least one LLM API key (Gemini **or** ChatGPT)

---

## 📦 Installation

```bash
npm install
```

---

## ⚙️ Configuration

### 1. Copy the example env file

```bash
cp .env.example .env
```

### 2. Configure your API keys in `.env`

```dotenv
# ─── LLM Provider (optional) ─────────────────────────────────────────────────
# Force a specific provider: "gemini" | "chatgpt"
# If not set, auto-detection applies (Gemini takes priority if both keys exist)
# LLM_PROVIDER=gemini

# ─── Google Gemini ────────────────────────────────────────────────────────────
# Get your key at: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here
# GEMINI_MODEL=gemini-2.0-flash   # optional, default: gemini-2.0-flash

# ─── OpenAI ChatGPT ───────────────────────────────────────────────────────────
# Get your key at: https://platform.openai.com/api-keys
OPENAI_API_KEY=your_openai_api_key_here
# CHATGPT_MODEL=gpt-3.5-turbo     # optional, default: gpt-3.5-turbo

# ─── Open Exchange Rates (required for currency conversion) ───────────────────
# Get your key at: https://openexchangerates.org/signup (free plan available)
OPEN_EXCHANGE_APP_ID=your_open_exchange_app_id_here

PORT=3000
```

### Provider Selection Logic

| Scenario | Result |
|---|---|
| Only `GEMINI_API_KEY` is set | Uses **Gemini** |
| Only `OPENAI_API_KEY` is set | Uses **ChatGPT** |
| Both keys are set | Uses **Gemini** (logs a warning) |
| `LLM_PROVIDER=gemini` | Forces **Gemini** (requires `GEMINI_API_KEY`) |
| `LLM_PROVIDER=chatgpt` | Forces **ChatGPT** (requires `OPENAI_API_KEY`) |
| No keys set | Throws startup error |

---

## ▶️ Running the app

```bash
# development
npm run start

# watch mode (hot reload)
npm run start:dev

# production
npm run start:prod
```

---

## 📚 API Documentation

Swagger UI is auto-generated. Once the app is running, navigate to:

```
http://localhost:3000/api
```

---

## 🧪 Testing the API

### cURL

```bash
curl -X POST http://localhost:3000/chatbot/ask \
  -H "Content-Type: application/json" \
  -d '{"enquiry": "What is the price of the watch in Euros?"}'
```

### Postman / Insomnia / Swagger UI

Use the Swagger UI at `http://localhost:3000/api` for interactive testing.

---

## 🗂️ Project Structure

```
src/
├── chatbot/
│   ├── llm/
│   │   ├── llm-provider.interface.ts   # Shared ILLMProvider interface
│   │   ├── llm-provider.factory.ts     # Auto-detects provider from env
│   │   ├── chatgpt.provider.ts         # OpenAI ChatGPT implementation
│   │   └── gemini.provider.ts          # Google Gemini implementation
│   ├── chatbot.service.ts              # Core chatbot logic (provider-agnostic)
│   ├── chatbot.controller.ts           # REST endpoints
│   ├── products.service.ts             # Product search from CSV
│   └── currency.service.ts             # Currency conversion via Open Exchange Rates
└── main.ts
```

---

## 📝 License

[MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE)
# wizybot-chatbot
# wizybot-chatbot
