#!/bin/bash
set -e

echo "🚀 Starting Deployment of Sleek Dating App on AWS EC2..."

# 1. Update OS and install Docker and Git
echo "📦 Installing prerequisites..."
sudo yum update -y
sudo yum install git -y

# Check if docker is installed
if ! command -v docker &> /dev/null; then
    sudo amazon-linux-extras install docker -y
    sudo systemctl enable docker
    sudo systemctl start docker
    sudo usermod -a -G docker ec2-user
    echo "✅ Docker installed. (Note: You may need to logout and log back in for docker group permissions to apply)."
fi

# Check if docker-compose is installed
if ! command -v docker-compose &> /dev/null; then
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    echo "✅ Docker Compose installed."
fi

# 2. Clone the repository (if not already done)
if [ ! -d "sleek" ]; then
    echo "📥 Cloning repository..."
    git clone https://github.com/ericthomaskunnil-del/sleek.git
fi

cd sleek

# Pull latest changes
echo "🔄 Pulling latest changes from GitHub..."
git pull origin main

# 3. Build and launch with Docker Compose
echo "🏗️ Building and starting the containers..."
docker-compose up -d --build

echo "🎉 Deployment complete! The app is now running."
echo "🌍 You can access it by navigating to your EC2 instance's Public IPv4 address in your browser."
echo "⚠️  Ensure your EC2 Security Group allows inbound HTTP traffic on Port 80."
