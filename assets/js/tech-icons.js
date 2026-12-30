// Tech name -> file in assets/icons. Brand logos keep their own colours; concepts use lime line icons.
const ICONS = {
  'NestJS': 'nestjs', 'Laravel': 'laravel', 'Laravel (PHP)': 'laravel', 'Express': 'express', 'Go': 'go', 'Go (Gin)': 'go', 'Node.js': 'nodejs',
  'REST API': 'api', 'WebSocket': 'websocket', 'Socket.IO': 'socketio', 'Redis': 'redis', 'FastAPI': 'fastapi',
  'Next.js': 'nextjs', 'React': 'react', 'React.js': 'react', 'TypeScript': 'typescript', 'JavaScript': 'javascript', 'Tailwind CSS': 'tailwind', 'Flutter': 'flutter', 'Dart': 'dart',
  'PostgreSQL': 'postgresql', 'MySQL': 'mysql', 'SQL Server': 'sqlserver', 'Prisma': 'prisma', 'Firebase': 'firebase', 'Swagger': 'swagger', 'Swagger / OpenAPI': 'swagger', 'Postman': 'postman',
  'JWT': 'jwt', 'RBAC': 'rbac', 'OAuth2': 'oauth', 'Burp Suite': 'burpsuite', 'Automation Testing': 'automation', 'Regression Testing': 'regression', 'API Testing': 'apitest',
  'Docker': 'docker', 'GitHub Actions': 'githubactions', 'Nginx': 'nginx', 'Apache': 'apache', 'Linux Server Admin': 'linux',
  'Git': 'git', 'DBeaver': 'dbeaver', 'Agile/Scrum': 'agile', 'Code Review': 'review', 'System Design': 'systemdesign', 'Technical Documentation': 'docs', 'Midtrans': 'payment',
  'tag.cross': 'crossplatform', 'tag.bugFix': 'bugfix', 'tag.integration': 'integration', 'tag.architecture': 'architecture',
};
export const icon = name => (ICONS[name] ? `<img class="tech-icon" src="assets/icons/${ICONS[name]}.svg" alt="" width="24" height="24" decoding="async">` : '');
