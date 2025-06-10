# Stay Backend API 🏠

![Stay App](https://staywithstay.com/favicon.png)

## 📝 Project Description

Stay is a comprehensive vacation rental management platform that connects property managers with guests seeking accommodations. The platform provides a seamless booking experience with features for property browsing, booking management, guest communication, and payment processing.

### Target Audience

- **Property Managers & Owners**: Manage listings, bookings, and guest communications
- **Guests**: Search, book, and manage vacation rental properties
- **Administrators**: Oversee platform operations and user management

### Key Features

- 🏘️ Property listing and management
- 🔍 Advanced search and filtering capabilities
- 📅 Booking and reservation management
- 💰 Secure payment processing
- 📱 User account management
- 📨 Communication tools (email, SMS)
- 📊 Analytics and reporting
- 🔄 Integration with external services (Hostaway, Nextpax, Ownerrez, Rentals United, Booking.com, etc.)

## ⚙️ How It Works

The Stay backend is built on a modular architecture using NestJS framework. The system consists of several interconnected components:

### Core Components:

1. **Authentication System**: Handles user registration, login, and session management using JWT and Google OAuth
2. **Inventory Management**: Manages property listings, availability, and pricing
3. **Booking Engine**: Processes reservations and handles booking workflow
4. **Payment Gateway**: Integrates with Stripe for secure payment processing
5. **Communication Service**: Sends notifications via email (SendGrid) and SMS (Twilio)
6. **Analytics & Marketing**: Integrates with Klaviyo for customer data and marketing automation
7. **External Integrations**: Connects with various property listing aggregators (Redawning, Booking.com, OwnerRez, etc.)

### Data Flow:

1. Property data is synchronized from various external sources
2. Users search and filter properties based on their preferences
3. Users create inquiries which are directly sent to the property owners
4. Payment processing handles financial transactions
5. Communication services notify relevant parties
6. Analytics track user behavior and inquiry patterns

## 🔧 Dependencies

### Core Technologies

- **Node.js** (v22.13.1)
- **NestJS** (v11.0)
- **TypeScript** (v5.7+)
- **MongoDB** (for sessions and some data storage)
- **PostgreSQL** (primary database)
- **Redis** (caching and rate limiting)

### Major Libraries and Frameworks

- **@nestjs/jwt**: JWT authentication
- **@nestjs/passport**: Authentication strategies
- **@nestjs/mongoose**: MongoDB integration
- **@nestjs/typeorm**: PostgreSQL ORM
- **stripe**: Payment processing
- **@sendgrid/mail**: Email communication
- **twilio**: SMS communication
- **klaviyo-api**: Marketing automation
- **imagekit**: Image storage and manipulation
- **ioredis**: Redis client
- **axios**: HTTP client for API integrations

### External Services

- **Stripe**: Payment processing
- **SendGrid**: Email delivery
- **Twilio**: SMS messaging
- **Klaviyo**: Marketing automation
- **ImageKit**: Image hosting and optimization
- **Google OAuth**: Authentication
- **Datadog**: Monitoring and logging

## 🚀 Installation Steps

### Prerequisites

- Node.js v22.13.1
- Docker and Docker Compose
- Git

### Clone and Setup

```bash
# Clone the repository
git clone https://github.com/stayinc/backend.git
cd backend

# Create environment file
cp example.env .env

# Edit the .env file with your configuration
nano .env
```

### Install Dependencies

```bash
# Install dependencies using Yarn
yarn install
```

### Local Database Setup - Minimal Data

This project uses MongoDB, PostgreSQL, and Redis. Running docker compose up on a new clone will create the databases in the .local directory.

#### Postgres:

```
User: stayapp_local_pg
Password: staypgpass
```

#### MongoDB:

```
User: stayapp_local
Password: testing123
```

#### Setup with docker compose

```bash
docker compose up -d
```

### Local Database Setup - From Backup

#### MongoDB:

1. Download a backup from Mongo Atlas - this will be a .tar.gz file
2. Untar the file and copy the contents into `.local/mongodata`

#### Postgres:

1. Download the backups from each of the postgres database in Digital Ocean
2. Import the backups into the postgres database

<!-- **PostgreSQL:**

PostgreSQL is used as a legacy data source. You have several options for running it locally:

1.  **Install Natively**: Install PostgreSQL directly on your operating system. Refer to the [official PostgreSQL downloads page](https://www.postgresql.org/download/) or use a package manager like `brew` (macOS) or `apt` (Debian/Ubuntu).
2.  **Use Docker**: Run PostgreSQL in a Docker container. You can use the official image:
    ```bash
    # Example: Start a PostgreSQL container
    docker run --name some-postgres -e POSTGRES_PASSWORD=mysecretpassword -p 5432:5432 -d postgres
    ```
    Replace `mysecretpassword` with a secure password and adjust parameters as needed.

*Note*: After setting up PostgreSQL (either natively or via Docker), you will likely need to restore a database dump from staging or production to populate it with data. Update your `.env` file with the correct connection details (`READ_DB_USER`, `READ_DB_PASS`, `READ_DB_HOST`, `READ_DB_PORT`). Refer to the [Environment Setup](#-environment-setup) section for details on obtaining and restoring dumps. -->

## Environment Setup

### Required Environment Variables

Key environment variables that need to be configured:

- **General Configuration**:

    - `ENVIRONMENT`: Application environment (local, staging, production)
    - `PORT`: Server port (default: 3000)
    - `API_URL`: Backend API URL
    - `CLIENT_URL`: Frontend client URL
    - `JWT_SECRET`: Secret key for JWT token generation

- **Database Configuration**:

    - `MONGODB_URI`: MongoDB connection string
    - `MONGODB_DB_NAME`: MongoDB database name
    - `READ_DB_USER`: PostgreSQL username
    - `READ_DB_PASS`: PostgreSQL password
    - `READ_DB_HOST`: PostgreSQL host
    - `READ_DB_PORT`: PostgreSQL port

- **Third-Party Services**:
    - `STRIPE_SECRET_KEY`: Stripe API secret key
    - `SENDGRID_API_KEY`: SendGrid API key
    - `TWILIO_ACCOUNT_SID`: Twilio account SID
    - `TWILIO_AUTH_TOKEN`: Twilio auth token
    - `KLAVIYO_PRIVATE_API_KEY`: Klaviyo API key
    - `IMAGEKIT_PUBLIC_KEY`: ImageKit public key
    - `IMAGEKIT_PRIVATE_KEY`: ImageKit private key

All environment variables are configured in the configuration file at `src/config/configuration.ts`
You can refer to the configuration file, which declares and validates all the required environment variables.

There's also an example `.env` file available (example.env). You can copy this, paste it into your local `.env` file, and fill in the appropriate values.

For guidance on setting up a local PostgreSQL database, refer to [this guide](https://www.codecademy.com/article/installing-and-using-postgresql-locally).
If you choose to run PostgreSQL locally, you will need to obtain a database dump from either the staging or production environment and restore it to your local instance to populate it with data.
For detailed instructions on PostgreSQL backup and restore procedures, consult the [official documentation](https://www.postgresql.org/docs/current/backup.html).

**Database Migrations:**

Developers do not need to run any database migrations for PostgreSQL. The PostgreSQL database serves as a legacy data source and is primarily used for supporting older functions; it does not receive schema updates.

The primary database is MongoDB, which is a NoSQL document database and does not require traditional schema migrations in the same way relational databases do.
The existing migrations found in the `src/migration` directory relate to the data transfer process from PostgreSQL to MongoDB.

The `ListingFromPriceMigration` can be scheduled using the `MIGRATION_LISTINGS_FROM_PRICE_SCHEDULE` environment variable, and the `ListingMigration` can be scheduled using the `STAYAPP_IMPORT_CHANGE_SCHEDULE` environment variable.

Alternatively, these specific migrations can be triggered manually via REST API endpoints. These endpoints are defined in the `MigrationController` located at `src/migration/migration.controller.ts` and can be accessed by hitting the `/migrate/**` routes directly on the application pod.

### Generate Example Environment File

The project includes a script to generate an example environment file:

```bash
yarn generate:env
```

## 🏃‍♂️ How to Start

**Important:** Before starting the application, ensure your required databases (MongoDB and PostgreSQL) are running and accessible. Refer to the [Database Setup](#database-setup) section for details.

### Development Mode

```bash
# Run in development mode with hot reload
yarn start:dev
```

### Debug Mode

```bash
# Run in debug mode
yarn start:debug
```

### Production Mode

```bash
# Build the application
yarn build

# Start in production mode
yarn start:prod
```

### Using Docker

```bash
# Build Docker image
docker build -t stayapp-new:latest .

# Run with Docker Compose
docker-compose up -d
```

Once started, the API will be available at: `http://localhost:{PORT}/api/v4`

## Developer's Personal Setup

### PostgreSQL Instance Usage

Note: This reflects one developer's personal setup preference. They often utilize different PostgreSQL instances—switching between local postgres instances or cloud-based databases (e.g., from staging or production environments via restored dumps) depending on the specific task requirements and resource availability. Ensure your `.env` configuration points to the correct PostgreSQL instance for your current work.

### Managing PostgreSQL on DigitalOcean

If using a DigitalOcean Managed PostgreSQL Database, here are quick references for common tasks:

- **Create Cluster**: Go to `Create` -> `Databases`, select `PostgreSQL`, choose configuration/region, and name it.
- **Resize/Scale**: Select the cluster -> `Settings` tab -> `Cluster configuration` -> `Edit` -> Adjust node size/count -> `Save`.
- **Add Users/Databases**: Select the cluster -> `Users & Databases` tab -> Add names -> `Save`. (Manage specific permissions via a client).
- **Create Connection Pools**: Select the cluster -> `Connection Pools` tab -> `Create a Connection Pool` -> Configure details -> `Create Pool`.
- **Delete Cluster**: Select the cluster -> `Settings` tab -> `Destroy this database cluster` -> `Destroy` -> Confirm name -> `Destroy`.

For more detailed instructions, refer to the [DigitalOcean PostgreSQL Quickstart Guide](https://docs.digitalocean.com/products/databases/postgresql/getting-started/quickstart/).

## 🧪 Testing

```bash
# Run unit tests
yarn test

# Run tests with coverage
yarn test:cov

# Run end-to-end tests
yarn test:e2e
```

## 🛠️ How to get in to the vault

To access secrets stored in HashiCorp Vault within the Kubernetes cluster, follow these steps:

### 1. Port-Forwarding

Forward the Vault service port to your local machine. This allows you to interact with Vault using the Vault CLI or UI from your local environment.

```bash
kubectl port-forward vault-0 8200:8200 -n vault
```

### 2. Access Vault Pod (Optional - For Direct Interaction)

If you need to execute commands directly within the Vault pod:

```bash
kubectl exec vault-0 -n vault --stdin --tty -- sh
```

### 3. Login to Vault

Authenticate with Vault. You need the root token (for initial setup or emergencies) or use an appropriate authentication method configured for your cluster (like Kubernetes auth).

```bash
# Example using root token (replace <root_token> with the actual token)
vault login <root_token>
```

### 4. Accessing Secrets

Once authenticated and authorized, you can list and read secrets. Secrets are typically organized by environment and service.

```bash
# List secrets within a specific path
vault kv list secret/
```

Refer to the official HashiCorp documentation for more details on Vault-Kubernetes integration: [Manage Kubernetes native secrets with the Vault Secrets Operator](https://developer.hashicorp.com/vault/tutorials/kubernetes/vault-secrets-operator)

## 🔄 Deployment Management

To find and restart a deployment in Kubernetes, follow these steps:

### 1. List Available Clusters

Use DigitalOcean CLI to list all available clusters:

```bash
doctl kubernetes clusters list
```

This will show all available clusters with their IDs, names, regions, and other details.

### 2. Switch Between Clusters

The context name format combines the region and cluster name:

```bash
kubectl config use-context do-<region>-<cluster-name>
```

For example: `do-tor1-production-cluster`

### 3. Switch to the Appropriate Cluster Context

```bash
kubectl config use-context do-tor1-production-cluster
```

### 4. List All Available Deployments

```bash
kubectl get deployments
```

### 5. Restart a Specific Deployment

```bash
kubectl rollout restart deployment <deployment-name>
```

Replace `<deployment-name>` with the name of the deployment you want to restart from the list obtained in the previous step.

### 6. Check Pod Status

To verify the status of all running pods in the current cluster:

```bash
kubectl get pods
```

This will display a list of all pods with their status, restarts, and age. Use this to quickly identify if any pods are down or experiencing issues.

A healthy pod should show `Running` in the STATUS column. Other statuses like `CrashLoopBackOff`, `Error`, or `Pending` may indicate problems that need attention.

## Database

To connect to the mongodb database get the uri connection string from the vault for the environment you want to connect to

## 📚 Documentation

API documentation is available through Swagger UI when the application is running:

```
http://localhost:{PORT}/api/v4/docs
```

## 🤝 Contributing

Please follow the existing code style and submit PRs for any changes.

## 👥 Support

For questions or support, please contact the development team at [support@stayapp.co](mailto:support@stayapp.co)
