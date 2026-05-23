# AWS Infrastructure Setup Guide

## Overview

This guide covers setting up three separate environments (Dev, Staging, Production) on AWS with EC2 instances and SQL Server databases.

## Prerequisites

- AWS Account with appropriate IAM permissions
- AWS CLI installed and configured
- Windows-based EC2 instances (Amazon Linux 2 or Ubuntu 20.04)
- SQL Server instances (AWS RDS or self-managed)

## Step 1: Create EC2 Instances

### For Each Environment (Dev, Staging, Prod):

```bash
# Using AWS CLI
aws ec2 run-instances \
  --image-id ami-0c55b159cbfafe1f0 \
  --instance-type t3.micro \
  --key-name tradequt-key \
  --security-groups tradequt-sg \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=tradequt-dev-app}]'
```

### Instance Setup (SSH into each instance)

```bash
# Connect to instance
ssh -i ~/tradequt-key.pem ec2-user@<instance-ip>

# Update system
sudo yum update -y

# Install Node.js
curl -sL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Create app directories
sudo mkdir -p /app/{backend,frontend}
sudo chown -R ec2-user:ec2-user /app

# Create logs directory
mkdir -p /app/logs
chmod 755 /app/logs

# Install Nginx for frontend
sudo yum install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

## Step 2: Create SQL Server Instances

### Using AWS RDS

```bash
aws rds create-db-instance \
  --db-instance-identifier tradequt-dev-sqlserver \
  --db-instance-class db.t3.micro \
  --engine sqlserver-se \
  --master-username admin \
  --master-user-password '<strong-password>' \
  --allocated-storage 20 \
  --storage-encrypted
```

### Create Databases

```bash
# Connect to SQL Server instance
sqlcmd -S <instance-endpoint> -U admin -P '<password>'

-- Create database
CREATE DATABASE [TanalysisDB_Dev];
GO

-- Set recovery model
ALTER DATABASE [TanalysisDB_Dev] SET RECOVERY SIMPLE;
GO
```

## Step 3: Configure Security Groups

```bash
# Create security group
aws ec2 create-security-group \
  --group-name tradequt-sg \
  --description "TradeQut application security group"

# Allow SSH from GitHub Actions
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxx \
  --protocol tcp \
  --port 22 \
  --cidr 0.0.0.0/0

# Allow HTTP/HTTPS from internet
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxx \
  --protocol tcp \
  --port 80 \
  --cidr 0.0.0.0/0

aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxx \
  --protocol tcp \
  --port 443 \
  --cidr 0.0.0.0/0

# Allow SQL Server from EC2
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxx \
  --protocol tcp \
  --port 1433 \
  --source-group sg-xxxxx
```

## Step 4: Configure SSH Access

```bash
# On your local machine, generate SSH key pair
ssh-keygen -t rsa -b 4096 -f ~/.ssh/tradequt-dev -N ""

# Create AWS key pair
aws ec2 import-key-pair \
  --key-name tradequt-dev \
  --public-key-material file://~/.ssh/tradequt-dev.pub

# Test connection
ssh -i ~/.ssh/tradequt-dev ec2-user@<instance-ip>
```

## Step 5: Configure GitHub Secrets

In your GitHub repository settings, add these secrets:

### Dev
```
AWS_DEV_SSH_KEY = (contents of ~/.ssh/tradequt-dev)
AWS_DEV_HOST = <dev-instance-public-ip>
AWS_DEV_USER = ec2-user
DEV_DB_CONNECTION = Server=<dev-rds-endpoint>;Database=TanalysisDB_Dev;User=admin;Password=<password>;
```

### Staging
```
AWS_STAGING_SSH_KEY = (contents of ~/.ssh/tradequt-staging)
AWS_STAGING_HOST = <staging-instance-public-ip>
AWS_STAGING_USER = ec2-user
STAGING_DB_CONNECTION = Server=<staging-rds-endpoint>;Database=TanalysisDB_Staging;...
```

### Production
```
AWS_PROD_SSH_KEY = (contents of ~/.ssh/tradequt-prod)
AWS_PROD_HOST = <prod-instance-public-ip>
AWS_PROD_USER = ec2-user
PROD_DB_CONNECTION = Server=<prod-rds-endpoint>;Database=TanalysisDB_Prod;...
```

## Monitoring

### View Application Logs

```bash
# SSH into instance
ssh -i ~/.ssh/tradequt-dev ec2-user@<instance-ip>

# View logs
pm2 logs tradequt-backend
tail -f /app/logs/error.log
```

## Backup Strategy

### RDS Automated Backups
- Dev: 7-day retention
- Staging: 14-day retention
- Production: 30-day retention

```bash
aws rds modify-db-instance \
  --db-instance-identifier tradequt-dev-sqlserver \
  --backup-retention-period 7 \
  --apply-immediately
```

## Cost Optimization

- Use t3 instances (burstable, cost-effective)
- Enable auto-shutdown for non-production during off-hours
- Use RDS reserved instances for production (save 30-50%)
- Monitor CloudWatch metrics regularly
