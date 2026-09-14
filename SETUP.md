# PINBOT Setup Guide

## Quick Start - 5 Minutes

### Option 1: Docker (Recommended)

```bash
# Clone repository
git clone https://github.com/manishhustle/pinbot.git
cd pinbot

# Setup environment
cp .env.example .env
# Edit .env and add your API keys

# Start with Docker
docker-compose up -d

# Access:
# - Frontend: http://localhost:3000
# - Backend: http://localhost:5000/api/health
```

### Option 2: Local Setup

```bash
# Clone repository
git clone https://github.com/manishhustle/pinbot.git
cd pinbot

# Setup environment
cp .env.example .env
# Edit .env with your API keys

# Install Python dependencies
pip install -r requirements.txt

# Start backend
python backend/app.py

# In another terminal, serve frontend
python -m http.server 8000 --directory frontend

# Access: http://localhost:8000
```

## Configuration

### Required API Keys

1. **OpenAI API Key** (for GPT-4)
   - Get from: https://platform.openai.com/api-keys
   - Set in `.env`: `OPENAI_API_KEY=sk-...`

2. **GitHub Token** (for GitHub operations)
   - Generate at: https://github.com/settings/tokens
   - Scopes: repo, user, gist
   - Set in `.env`: `GITHUB_TOKEN=ghp_...`

3. **Bing Search API** (optional, for web search)
   - Get from: https://www.microsoft.com/en-us/bing/apis/bing-web-search-api
   - Set in `.env`: `BING_SEARCH_KEY=...`

4. **Google Search API** (optional, for web search)
   - Set up at: https://programmablesearchengine.google.com/
   - Set in `.env`: `GOOGLE_SEARCH_KEY=...`

## File Structure

```
pinbot/
├── frontend/
│   ├── index.html          # Main UI
│   ├── styles.css          # Styling
│   └── script.js           # Frontend logic
├── backend/
│   ├── app.py              # Flask application
│   └── agents/
│       ├── command_processor.py
│       ├── web_searcher.py
│       ├── browser_automation.py
│       └── github_manager.py
├── utils/
│   └── logger.py
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
├── .env.example
└── README.md
```

## Features Overview

### 🎤 Voice Control
- Click the microphone button
- Speak naturally: "Search for AI news", "Login to GitHub"
- System responds with voice and text

### 🔍 Web Search
- Searches multiple engines (Google, Bing)
- Returns top results with titles and URLs
- Supports image and news search

### 🔐 Web Automation
- Automated login to websites
- Form filling and data extraction
- Browser interaction scripting
- Currently supports: Gmail, GitHub, Facebook

### 💻 GitHub Integration
- Create issues and pull requests
- List repositories
- Create new repositories
- Full GitHub API access

### ⚙️ Task Automation
- Multi-step automation workflows
- Task progress tracking
- Error handling and retry logic

## API Endpoints

### Health & Status
```bash
GET /api/health
GET /api/status
```

### Command Processing
```bash
POST /api/process-command
Body: { "command": "Search for AI news" }
```

### Web Operations
```bash
POST /api/search
Body: { "query": "python machine learning" }

POST /api/login
Body: { "service": "gmail", "username": "...", "password": "..." }

POST /api/automate-step
Body: { "type": "navigate", "data": { "url": "https://..." } }
```

### GitHub Operations
```bash
POST /api/github
Body: { "type": "create_issue", "title": "...", "body": "..." }
```

## Troubleshooting

### Backend won't start
```bash
# Check Python version
python --version  # Should be 3.9+

# Check dependencies
pip install -r requirements.txt

# Check logs
tail -f logs/pinbot.log
```

### Frontend not connecting to backend
```bash
# Ensure backend is running
curl http://localhost:5000/api/health

# Check CORS is enabled in app.py
# Check API_URL in script.js matches your backend
```

### Voice recognition not working
```bash
# Check browser compatibility (Chrome/Edge recommended)
# Check microphone permissions
# Check browser console for errors
```

### GitHub operations failing
```bash
# Verify GitHub token in .env
# Check token has required scopes: repo, user
# Generate new token if expired
```

## Development

### Running Tests
```bash
pytest tests/ -v
```

### Code Quality
```bash
# Format code
black backend/ utils/ agents/

# Lint
pylint backend/ utils/ agents/

# Type checking
mypy backend/ utils/ agents/
```

### Frontend Development
```bash
# Live reload
python -m http.server 8000 --directory frontend

# Inspect browser console (F12)
```

## Production Deployment

### Environment Variables
```bash
FLASK_ENV=production
FLASK_DEBUG=False
PORT=5000
```

### Using Gunicorn
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 backend.app:app
```

### Using Nginx
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        root /var/www/pinbot/frontend;
        try_files $uri $uri/ /index.html;
    }
}
```

### SSL/HTTPS
```bash
# Using Let's Encrypt
sudo certbot certonly --standalone -d your-domain.com
```

## Security Checklist

- [ ] Store all secrets in `.env` (never commit)
- [ ] Use OAuth2 for third-party logins when possible
- [ ] Enable HTTPS in production
- [ ] Implement rate limiting
- [ ] Set CORS to your domain only
- [ ] Enable CSRF protection
- [ ] Validate all user inputs
- [ ] Use secure password hashing
- [ ] Enable logging and monitoring
- [ ] Regular security updates

## Performance Optimization

### Caching
```python
from flask_caching import Cache
cache = Cache(app, config={'CACHE_TYPE': 'redis'})
```

### Database
- Use connection pooling
- Add indexes to frequently queried columns
- Archive old logs

### Frontend
- Minify CSS/JS in production
- Enable gzip compression
- Use CDN for static assets
- Lazy load images

## Monitoring

### Application Health
```bash
# Check every 30 seconds
watch -n 30 'curl http://localhost:5000/api/health'
```

### Logs
```bash
# View logs
tail -f logs/pinbot.log

# Search logs
grep "ERROR" logs/pinbot.log
```

### System Resources
```bash
# Monitor resource usage
htop

# Docker stats
docker stats
```

## Support & Resources

- 📖 [Full Documentation](./README.md)
- 🐛 [Report Issues](https://github.com/manishhustle/pinbot/issues)
- 💬 [Discussions](https://github.com/manishhustle/pinbot/discussions)
- 🚀 [Feature Requests](https://github.com/manishhustle/pinbot/discussions/new)

## Next Steps

1. Complete setup following one of the quick start options
2. Add your API keys to `.env`
3. Test the system health: `curl http://localhost:5000/api/health`
4. Open frontend and try voice commands
5. Check logs for any issues: `tail -f logs/pinbot.log`
6. Customize for your needs

Happy automation! 🤖✨
