"""
GitHub Manager - Handles GitHub operations
"""

import logging
from typing import Dict, Any, List, Optional
import os

logger = logging.getLogger(__name__)


class GitHubManager:
    """
    Manages GitHub operations using PyGithub
    """

    def __init__(self):
        self.github_token = os.getenv('GITHUB_TOKEN')
        self.github_username = os.getenv('GITHUB_USERNAME')
        self.default_repo = os.getenv('GITHUB_REPO')
        self.github = None
        self.authenticated = False

    def authenticate(self, token: str = None) -> bool:
        """
        Authenticate with GitHub
        
        Args:
            token: GitHub personal access token
            
        Returns:
            True if authentication successful
        """
        try:
            from github import Github
            
            token = token or self.github_token
            if not token:
                logger.error("GitHub token not provided")
                return False
            
            self.github = Github(token)
            self.github.get_user().login  # Test authentication
            self.authenticated = True
            logger.info("GitHub authenticated successfully")
            return True
        except Exception as e:
            logger.error(f"GitHub authentication error: {str(e)}")
            self.authenticated = False
            return False

    def is_authenticated(self) -> bool:
        """
        Check if authenticated with GitHub
        """
        return self.authenticated

    def create_issue(self, title: str, body: str = '', labels: List[str] = None, repo: str = None) -> Dict[str, Any]:
        """
        Create a GitHub issue
        
        Args:
            title: Issue title
            body: Issue description
            labels: List of labels
            repo: Repository name (owner/repo format)
            
        Returns:
            Issue details
        """
        try:
            if not self.authenticated:
                return {'success': False, 'error': 'Not authenticated with GitHub'}
            
            repo = repo or self.default_repo
            if not repo:
                return {'success': False, 'error': 'No repository specified'}
            
            logger.info(f"Creating issue in {repo}: {title}")
            
            repo_obj = self.github.get_repo(repo)
            issue = repo_obj.create_issue(
                title=title,
                body=body,
                labels=labels or []
            )
            
            logger.info(f"Issue created: {issue.number}")
            return {
                'success': True,
                'issue_number': issue.number,
                'issue_url': issue.html_url,
                'title': issue.title,
            }
        except Exception as e:
            logger.error(f"Error creating issue: {str(e)}")
            return {'success': False, 'error': str(e)}

    def create_pull_request(self, title: str, body: str = '', head: str = None, base: str = 'main', repo: str = None) -> Dict[str, Any]:
        """
        Create a GitHub pull request
        
        Args:
            title: PR title
            body: PR description
            head: Source branch
            base: Target branch
            repo: Repository name
            
        Returns:
            PR details
        """
        try:
            if not self.authenticated:
                return {'success': False, 'error': 'Not authenticated with GitHub'}
            
            repo = repo or self.default_repo
            if not repo or not head:
                return {'success': False, 'error': 'Missing required parameters'}
            
            logger.info(f"Creating PR in {repo}: {title}")
            
            repo_obj = self.github.get_repo(repo)
            pr = repo_obj.create_pull(
                title=title,
                body=body,
                head=head,
                base=base
            )
            
            logger.info(f"PR created: {pr.number}")
            return {
                'success': True,
                'pr_number': pr.number,
                'pr_url': pr.html_url,
                'title': pr.title,
            }
        except Exception as e:
            logger.error(f"Error creating PR: {str(e)}")
            return {'success': False, 'error': str(e)}

    def get_repositories(self, username: str = None) -> Dict[str, Any]:
        """
        Get list of repositories
        
        Args:
            username: GitHub username (defaults to authenticated user)
            
        Returns:
            List of repositories
        """
        try:
            if not self.authenticated:
                return {'success': False, 'error': 'Not authenticated with GitHub'}
            
            username = username or self.github_username
            user = self.github.get_user(username)
            
            repos = []
            for repo in user.get_repos():
                repos.append({
                    'name': repo.name,
                    'url': repo.html_url,
                    'description': repo.description,
                    'stars': repo.stargazers_count,
                    'language': repo.language,
                })
            
            logger.info(f"Found {len(repos)} repositories for {username}")
            return {
                'success': True,
                'repositories': repos,
                'count': len(repos),
            }
        except Exception as e:
            logger.error(f"Error fetching repositories: {str(e)}")
            return {'success': False, 'error': str(e)}

    def create_repository(self, name: str, description: str = '', private: bool = False) -> Dict[str, Any]:
        """
        Create a new GitHub repository
        
        Args:
            name: Repository name
            description: Repository description
            private: Whether repository should be private
            
        Returns:
            Repository details
        """
        try:
            if not self.authenticated:
                return {'success': False, 'error': 'Not authenticated with GitHub'}
            
            logger.info(f"Creating repository: {name}")
            
            user = self.github.get_user()
            repo = user.create_repo(
                name=name,
                description=description,
                private=private,
                auto_init=True
            )
            
            logger.info(f"Repository created: {repo.name}")
            return {
                'success': True,
                'repo_name': repo.name,
                'repo_url': repo.html_url,
                'description': repo.description,
            }
        except Exception as e:
            logger.error(f"Error creating repository: {str(e)}")
            return {'success': False, 'error': str(e)}

    def list_issues(self, repo: str = None, state: str = 'open') -> Dict[str, Any]:
        """
        List issues in a repository
        
        Args:
            repo: Repository name
            state: Issue state (open, closed, all)
            
        Returns:
            List of issues
        """
        try:
            if not self.authenticated:
                return {'success': False, 'error': 'Not authenticated with GitHub'}
            
            repo = repo or self.default_repo
            if not repo:
                return {'success': False, 'error': 'No repository specified'}
            
            repo_obj = self.github.get_repo(repo)
            issues = []
            
            for issue in repo_obj.get_issues(state=state):
                issues.append({
                    'number': issue.number,
                    'title': issue.title,
                    'url': issue.html_url,
                    'state': issue.state,
                    'created_at': issue.created_at.isoformat(),
                })
            
            return {
                'success': True,
                'issues': issues,
                'count': len(issues),
            }
        except Exception as e:
            logger.error(f"Error listing issues: {str(e)}")
            return {'success': False, 'error': str(e)}
