"""
INIT file for backend agents module
"""

from .command_processor import CommandProcessor
from .web_searcher import WebSearcher
from .browser_automation import BrowserAutomation
from .github_manager import GitHubManager

__all__ = [
    'CommandProcessor',
    'WebSearcher',
    'BrowserAutomation',
    'GitHubManager',
]
