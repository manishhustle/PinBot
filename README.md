# PINBOT - Futuristic AI Agent

A voice-controlled AI assistant with a Jarvis-style GUI that automates web tasks, searches, logins, and GitHub operations.

## Features

✨ **Futuristic GUI**
- Holographic core animation
- Waveform visualization
- Real-time system monitoring
- Animated particles and grid background
- Responsive design

🎤 **Voice Control**
- Speech-to-text using Web Speech API
- Natural language command processing
- Text-to-speech responses
- Real-time voice waveform visualization

🔍 **Web Automation**
- Web search across multiple engines
- Automated login to websites
- Browser automation with Puppeteer/Playwright
- Form filling and data extraction

⚙️ **Task Automation**
- Multi-step automation workflows
- Task progress tracking
- Error handling and retry logic

💻 **GitHub Integration**
- Create issues and pull requests
- Repository management
- GitHub API integration

🤖 **AI-Powered**
- GPT-4 integration for command understanding
- Natural language processing
- Context-aware responses

## Tech Stack

### Frontend
- HTML5, CSS3, JavaScript
- Web Audio API
- Web Speech API
- Canvas animations

### Backend
- Python 3.11+
- Flask & FastAPI
- OpenAI GPT-4
- Selenium/Playwright for browser automation
- SQLAlchemy ORM

### Infrastructure
- Docker & Docker Compose
- PostgreSQL
- Redis
- Nginx

## Installation

### Prerequisites
- Python 3.11+
- Node.js (optional, for frontend dev)
- Docker & Docker Compose (optional)
- OpenAI API key
- GitHub token (for GitHub integration)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/pinbot.git
   cd pinbot
   ```

2. **Setup environment**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Start backend**
   ```bash
   python backend/app.py
   ```

5. **Open frontend**
   ```bash
   # Open frontend/index.html in your browser
   # Or use a local server:
   python -m http.server 8000 --directory frontend
   ```

### Docker Setup

```bash
docker-compose up -d
```

Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Redis: localhost:6379
- PostgreSQL: localhost:5432

## Configuration

Edit `.env` file:

```env
# OpenAI API
OPENAI_API_KEY=your_key_here

# GitHub
GITHUB_TOKEN=your_token_here
GITHUB_USERNAME=your_username

# Search APIs
BING_SEARCH_KEY=your_key_here

# Flask
FLASK_ENV=development
PORT=5000
```

## Usage

### Voice Commands

1. Click the microphone button
2. Speak your command:
   - "Search for AI news"
   - "Login to Gmail"
   - "Create a GitHub issue"
   - "Automate this task"

### Text Commands

Type directly in the command input field and press Enter.

### Quick Actions

Use the preset buttons:
- 🔍 Search Web
- 🔐 Login
- ⚙️ Automate
- 💻 GitHub

## Project Structure

```
pinbot/
├── frontend/
│   ├── index.html          # Main UI
│   ├── styles.css          # Styling
│   └── script.js           # Frontend logic
├── backend/
│   ├── app.py              # Flask app
│   └── agents/
│       ├── command_processor.py
│       ├── web_searcher.py
│       ├── browser_automation.py
│       └── github_manager.py
├── utils/
│   └── logger.py           # Logging setup
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
├── .env.example
└── README.md
```

## API Endpoints

### Health & Status
- `GET /api/health` - Health check
- `GET /api/status` - System status

### Command Processing
- `POST /api/process-command` - Process user command

### Web Operations
- `POST /api/search` - Search the web
- `POST /api/login` - Automated login
- `POST /api/automate-step` - Execute automation step

### GitHub Operations
- `POST /api/github` - GitHub operations (create issue, PR, etc.)

## Development

### Running Tests
```bash
pytest tests/ -v
```

### Code Formatting
```bash
black backend/ utils/ agents/
pylint backend/ utils/ agents/
```

### Frontend Development
```bash
# Live reload with Python
python -m http.server 8000 --directory frontend
```

## Security

⚠️ **Important Security Notes:**

1. **Never commit `.env` file** - Use `.env.example` as template
2. **Store credentials securely** - Use environment variables or vaults
3. **Use OAuth2 when possible** - Avoid storing plain passwords
4. **Enable HTTPS** - Use SSL certificates in production
5. **Rate limiting** - Implement API rate limits
6. **CORS protection** - Configure CORS properly for your domain

## Roadmap

- [ ] Multi-language support
- [ ] Advanced task scheduling
- [ ] Email integration
- [ ] Slack/Discord bots
- [ ] Machine learning model training
- [ ] Mobile app (React Native)
- [ ] Advanced authentication (2FA, SSO)
- [ ] Analytics dashboard

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Support

- 📖 [Documentation](./docs)
- 🐛 [Report Issues](https://github.com/yourusername/pinbot/issues)
- 💬 [Discussions](https://github.com/yourusername/pinbot/discussions)

## Author

Created by [@manishhustle](https://github.com/manishhustle)

## Acknowledgments

- OpenAI for GPT-4 API
- Selenium & Playwright teams
- Flask & FastAPI communities
- Inspired by Iron Man's JARVIS

---

**Made with ❤️ and AI**
