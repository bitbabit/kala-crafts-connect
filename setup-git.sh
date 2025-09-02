#!/bin/bash

echo "🚀 Setting up Git for Railway Deployment"
echo

echo "📋 Step 1: Initializing Git repository..."
git init

echo "📋 Step 2: Adding all files..."
git add .

echo "📋 Step 3: Creating initial commit..."
git commit -m "Initial commit: Kala Crafts application"

echo
echo "✅ Git repository initialized successfully!"
echo
echo "📝 Next steps:"
echo "1. Create a GitHub repository at https://github.com"
echo "2. Copy the repository URL"
echo "3. Run these commands:"
echo "   git remote add origin YOUR_GITHUB_REPO_URL"
echo "   git branch -M main"
echo "   git push -u origin main"
echo
echo "🚂 Then deploy to Railway at https://railway.app"
echo
