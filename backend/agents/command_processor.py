"""
Command Processor - Interprets and routes user commands
"""

import json
import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)


class CommandProcessor:
    """
    Processes and interprets user commands
    """

    def __init__(self):
        self.command_history = []
        self.supported_actions = [
            'search_web',
            'login',
            'automate',
            'github_api',
            'email',
            'schedule',
        ]

    def process(self, command: str) -> Dict[str, Any]:
        """
        Process a user command
        
        Args:
            command: User's voice or text command
            
        Returns:
            Dictionary with action, parameters, and metadata
        """
        logger.info(f"Processing command: {command}")
        
        # Store in history
        self.command_history.append({
            'command': command,
            'timestamp': self._get_timestamp(),
        })
        
        # Extract intent and entities
        intent = self._extract_intent(command)
        entities = self._extract_entities(command)
        
        return {
            'command': command,
            'intent': intent,
            'entities': entities,
            'action': self._route_action(intent, entities),
        }

    def _extract_intent(self, command: str) -> str:
        """
        Extract the main intent from a command
        """
        command_lower = command.lower()
        
        if any(word in command_lower for word in ['search', 'find', 'look', 'query']):
            return 'search_web'
        elif any(word in command_lower for word in ['login', 'sign in', 'authenticate']):
            return 'login'
        elif any(word in command_lower for word in ['automate', 'automation', 'task']):
            return 'automate'
        elif any(word in command_lower for word in ['github', 'repository', 'pull request', 'issue']):
            return 'github_api'
        elif any(word in command_lower for word in ['email', 'send', 'message']):
            return 'email'
        elif any(word in command_lower for word in ['schedule', 'remind', 'timer']):
            return 'schedule'
        else:
            return 'general_chat'

    def _extract_entities(self, command: str) -> Dict[str, Any]:
        """
        Extract entities from the command
        """
        entities = {}
        
        # Simple entity extraction (in production, use NER)
        words = command.split()
        
        # Look for common entities
        for i, word in enumerate(words):
            if word.lower() in ['gmail', 'github', 'facebook', 'twitter', 'linkedin']:
                entities['service'] = word.lower()
            elif word.lower() == 'for':
                # Query after "for"
                if i + 1 < len(words):
                    entities['query'] = ' '.join(words[i+1:])
        
        return entities

    def _route_action(self, intent: str, entities: Dict) -> Dict[str, Any]:
        """
        Route to appropriate action based on intent
        """
        if intent == 'search_web':
            return {
                'type': 'search_web',
                'query': entities.get('query', ''),
            }
        elif intent == 'login':
            return {
                'type': 'login',
                'service': entities.get('service', ''),
            }
        elif intent == 'github_api':
            return {
                'type': 'github_api',
                'operation': entities.get('operation', 'status'),
            }
        else:
            return None

    def _get_timestamp(self) -> str:
        """
        Get current timestamp
        """
        from datetime import datetime
        return datetime.now().isoformat()

    def get_history(self) -> List[Dict]:
        """
        Get command history
        """
        return self.command_history
