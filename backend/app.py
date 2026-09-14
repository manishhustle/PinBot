"""
PINBOT - AI Agent Backend
Flask API Server for Voice Commands, Web Automation, and AI Processing
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os
import logging
from datetime import datetime
import openai
import json
from typing import Dict, Any, List
import asyncio
from concurrent.futures import ThreadPoolExecutor

# Import custom modules
from agents.command_processor import CommandProcessor
from agents.web_searcher import WebSearcher
from agents.browser_automation import BrowserAutomation
from agents.github_manager import GitHubManager
from utils.logger import setup_logger

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configure logging
logger = setup_logger(__name__)

# Configuration
app.config['JSON_SORT_KEYS'] = False
app.config['JSONIFY_PRETTYPRINT_REGULAR'] = True

# Initialize services
command_processor = CommandProcessor()
web_searcher = WebSearcher()
browser_automation = BrowserAutomation()
github_manager = GitHubManager()
executor = ThreadPoolExecutor(max_workers=5)

# Initialize OpenAI
openai.api_key = os.getenv('OPENAI_API_KEY')

# ============================================
# MIDDLEWARE & UTILITIES
# ============================================

def log_request(f):
    """Decorator to log all requests"""
    def wrapper(*args, **kwargs):
        logger.info(f"Incoming request: {request.method} {request.path}")
        return f(*args, **kwargs)
    wrapper.__name__ = f.__name__
    return wrapper

def create_response(message: str, result: Any = None, action: Dict = None, voice_response: str = None, status_code: int = 200):
    """Create standardized API response"""
    return jsonify({
        'status': 'success' if status_code == 200 else 'error',
        'message': message,
        'result': result,
        'action': action,
        'voice_response': voice_response,
        'timestamp': datetime.now().isoformat(),
    }), status_code

# ============================================
# HEALTH & STATUS ENDPOINTS
# ============================================

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return create_response('PINBOT system is online', {
        'status': 'online',
        'version': '2.0',
        'timestamp': datetime.now().isoformat(),
    })

@app.route('/api/status', methods=['GET'])
def get_status():
    """Get system status"""
    try:
        status = {
            'system': 'online',
            'ai_model': 'GPT-4',
            'voice_recognition': 'enabled',
            'web_automation': 'ready',
            'github_integration': 'connected' if github_manager.is_authenticated() else 'pending',
            'uptime': '00:00:00',
        }
        return create_response('System status retrieved', status)
    except Exception as e:
        logger.error(f"Error getting status: {str(e)}")
        return create_response(f"Error: {str(e)}", status_code=500)

# ============================================
# COMMAND PROCESSING ENDPOINT
# ============================================

@app.route('/api/process-command', methods=['POST'])
@log_request
def process_command():
    """Process user command using AI"""
    try:
        data = request.get_json()
        command = data.get('command', '').strip()

        if not command:
            return create_response('No command provided', status_code=400)

        logger.info(f"Processing command: {command}")

        # Use GPT-4 to understand and route the command
        ai_response = process_with_ai(command)
        
        # Extract action and response from AI
        action = ai_response.get('action')
        message = ai_response.get('message', 'Command processed')
        voice_response = ai_response.get('voice_response')
        result = ai_response.get('result')

        logger.info(f"Command response: {message}")

        return create_response(
            message=message,
            result=result,
            action=action,
            voice_response=voice_response
        )

    except Exception as e:
        logger.error(f"Error processing command: {str(e)}")
        return create_response(f"Error: {str(e)}", status_code=500)

# ============================================
# WEB SEARCH ENDPOINT
# ============================================

@app.route('/api/search', methods=['POST'])
@log_request
def search_web():
    """Search the web"""
    try:
        data = request.get_json()
        query = data.get('query', '').strip()

        if not query:
            return create_response('No search query provided', status_code=400)

        logger.info(f"Searching for: {query}")

        results = web_searcher.search(query)

        return create_response(
            message=f'Found {len(results)} results for "{query}"',
            result={'results': results, 'query': query}
        )

    except Exception as e:
        logger.error(f"Error searching web: {str(e)}")
        return create_response(f"Search error: {str(e)}", status_code=500)

# ============================================
# LOGIN ENDPOINT
# ============================================

@app.route('/api/login', methods=['POST'])
@log_request
def login():
    """Handle login automation"""
    try:
        data = request.get_json()
        service = data.get('service', '').strip()
        credentials = {
            'username': data.get('username'),
            'password': data.get('password'),
        }

        if not service or not credentials['username'] or not credentials['password']:
            return create_response('Missing required fields', status_code=400)

        logger.info(f"Attempting login to {service}")

        # Use browser automation to login
        success = browser_automation.login(service, credentials)

        if success:
            return create_response(f'Successfully logged into {service}', {
                'service': service,
                'status': 'logged_in'
            })
        else:
            return create_response(f'Login to {service} failed', status_code=401)

    except Exception as e:
        logger.error(f"Error during login: {str(e)}")
        return create_response(f"Login error: {str(e)}", status_code=500)

# ============================================
# AUTOMATION ENDPOINT
# ============================================

@app.route('/api/automate-step', methods=['POST'])
@log_request
def automate_step():
    """Execute an automation step"""
    try:
        data = request.get_json()
        step_type = data.get('type', '').strip()
        step_data = data.get('data', {})

        logger.info(f"Executing automation step: {step_type}")

        result = browser_automation.execute_step(step_type, step_data)

        return create_response(
            message=f'Step "{step_type}" executed successfully',
            result=result
        )

    except Exception as e:
        logger.error(f"Error executing automation: {str(e)}")
        return create_response(f"Automation error: {str(e)}", status_code=500)

# ============================================
# GITHUB ENDPOINT
# ============================================

@app.route('/api/github', methods=['POST'])
@log_request
def github_operation():
    """Perform GitHub operations"""
    try:
        data = request.get_json()
        operation = data.get('type', '').strip()

        logger.info(f"GitHub operation: {operation}")

        if operation == 'create_issue':
            result = github_manager.create_issue(
                title=data.get('title'),
                body=data.get('body'),
                labels=data.get('labels', [])
            )
        elif operation == 'create_pr':
            result = github_manager.create_pull_request(
                title=data.get('title'),
                body=data.get('body'),
                head=data.get('head'),
                base=data.get('base', 'main')
            )
        elif operation == 'get_repos':
            result = github_manager.get_repositories()
        elif operation == 'create_repo':
            result = github_manager.create_repository(
                name=data.get('name'),
                description=data.get('description')
            )
        else:
            return create_response(f'Unknown operation: {operation}', status_code=400)

        return create_response(
            message=f'GitHub operation "{operation}" completed',
            result=result
        )

    except Exception as e:
        logger.error(f"Error during GitHub operation: {str(e)}")
        return create_response(f"GitHub error: {str(e)}", status_code=500)

# ============================================
# AI PROCESSING FUNCTION
# ============================================

def process_with_ai(command: str) -> Dict[str, Any]:
    """Use GPT-4 to understand and process commands"""
    try:
        # Create prompt for GPT-4
        system_prompt = """You are PINBOT, an advanced AI assistant. Analyze the user's command and determine what action to take.

Respond ONLY with valid JSON in this exact format:
{
    "action": {
        "type": "search_web" | "login" | "automate" | "github_api" | null,
        "query": "string or null",
        "credentials": {"service": "string", "username": "string", "password": "string"} or null,
        "steps": [] or null,
        "operation": "string" or null
    },
    "message": "Human readable response",
    "voice_response": "Natural spoken response",
    "result": null
}

Action types:
- search_web: Search the internet. Include 'query' field.
- login: Login to a service. Include 'credentials' with service, username, password.
- automate: Automate tasks. Include 'steps' array with task steps.
- github_api: GitHub operations. Include 'operation' field (create_issue, create_pr, get_repos, create_repo).
- null: Just respond conversationally."""

        response = openai.ChatCompletion.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": command}
            ],
            temperature=0.7,
            max_tokens=500
        )

        response_text = response['choices'][0]['message']['content'].strip()
        
        # Parse JSON response
        try:
            parsed = json.loads(response_text)
            return parsed
        except json.JSONDecodeError:
            # If JSON parsing fails, return safe response
            return {
                "action": None,
                "message": "Processing command...",
                "voice_response": response_text,
                "result": None
            }

    except Exception as e:
        logger.error(f"Error in AI processing: {str(e)}")
        return {
            "action": None,
            "message": f"Error processing command: {str(e)}",
            "voice_response": "I encountered an error while processing your request.",
            "result": None
        }

# ============================================
# ERROR HANDLERS
# ============================================

@app.errorhandler(404)
def not_found(error):
    return create_response('Endpoint not found', status_code=404)

@app.errorhandler(500)
def internal_error(error):
    logger.error(f"Internal server error: {str(error)}")
    return create_response('Internal server error', status_code=500)

# ============================================
# INITIALIZATION
# ============================================

def init_services():
    """Initialize all services"""
    logger.info("Initializing PINBOT services...")
    
    try:
        # Initialize GitHub manager
        github_token = os.getenv('GITHUB_TOKEN')
        if github_token:
            github_manager.authenticate(github_token)
            logger.info("GitHub authentication successful")
        else:
            logger.warning("GitHub token not provided")
        
        # Initialize browser automation
        browser_automation.initialize()
        logger.info("Browser automation ready")
        
        logger.info("All services initialized successfully")
    except Exception as e:
        logger.error(f"Error during service initialization: {str(e)}")

# ============================================
# MAIN
# ============================================

if __name__ == '__main__':
    init_services()
    
    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('DEBUG', 'False') == 'True'
    
    logger.info(f"Starting PINBOT server on port {port}")
    app.run(host='0.0.0.0', port=port, debug=debug)
