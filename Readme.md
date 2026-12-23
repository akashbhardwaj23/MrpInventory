# Inventory

## App Usage

- Go to apps and Run

```bash
bun install
```

- Make a .env file and copy .env.example to it

```bash
cp .env.example .env
```

- Put Your Credentials  or use [Docker Credentials](#Docker Credentials)
- Run the app

```bash
bun run src/app.ts
```

# Docker Credentials

You can use Docker to run a MongoDB container locally instead of using a cloud-hosted MongoDB database.

- Install and start `docker` using docker desktop. Make sure Docker is installed and running on your machine
- Start a `mongo` container

```bash
docker run -d -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=yourpassword mongo
```

- Put the mongo connection url in `.env` file and update the `MONGODB_URI` with this url

```bash
mongodb://admin:yourpassword@localhost:27017/?authSource=admin
```

- Start the app

```bash
bun run src/app.ts
```
----

# Kubernetes Setup

To run this project, you will need to add kubernetes cluster either `locally` or from any `cloud provider`

## Local Kubernetes Cluster Installation

We will use [Docker](https://www.docker.com/) and [kind (Kubernetes IN Docker)](https://kind.sigs.k8s.io/) to create and manage a local Kubernetes cluster.

### 1. Install Docker

First, install Docker according to your operating system.

#### macOS

Open Docker Desktop and wait until Docker is running.

#### Linux (Ubuntu/Debian)

Install Docker:

```bash
sudo apt-get update
sudo apt-get install docker.io -y
```

Start and enable Docker:

```bash
sudo systemctl start docker
sudo systemctl enable docker
```

To run Docker commands without `sudo`:

```bash
sudo usermod -aG docker $USER
```

Log out and log back in for the group changes to take effect.

Verify Docker installation:

```bash
docker --version
docker ps
```

### 2. Install kind

`kind` allows you to run local Kubernetes clusters using Docker containers as Kubernetes nodes.

#### macOS

Using Homebrew:

```bash
brew install kind
```

#### Windows

Using Winget (PowerShell):

```powershell
winget install Kubernetes.kind
```

Alternatively, using Chocolatey:

```powershell
choco install kind
```

#### Linux (Ubuntu/Debian)

For AMD64 / x86_64:

```bash
curl -Lo ./kind https://kind.sigs.k8s.io/dl/v0.33.0/kind-linux-amd64
```

For ARM64:

```bash
curl -Lo ./kind https://kind.sigs.k8s.io/dl/v0.33.0/kind-linux-arm64
```

Make the binary executable and move it into your system PATH:

```bash
chmod +x ./kind
sudo mv ./kind /usr/local/bin/kind
```

Verify kind installation:

```bash
kind version
```

### 3. Install kubectl

`kubectl` is the Kubernetes command-line tool used to communicate with and manage your cluster.

Follow the official installation guide: https://kubernetes.io/docs/tasks/tools/

Verify installation:

```bash
kubectl version --client
```

### 4. Create a Local Kubernetes Cluster

Once Docker, kind, and kubectl are installed, create your cluster:

```bash
kind create cluster
```

This creates a Kubernetes cluster with a control-plane node running inside a Docker container.

### 5. Verify Your Cluster

Check the nodes:

```bash
kubectl get nodes
```

Check running pods:

```bash
kubectl get pods -A
```

### 6. Delete Your Local Cluster

When you no longer need the cluster:

```bash
kind delete cluster
```

---

### Useful Documentation

- [Docker Installation](https://docs.docker.com/get-started/get-docker/)
- [kind Documentation](https://kind.sigs.k8s.io/docs/user/quick-start/)
- [kubectl Installation](https://kubernetes.io/docs/tasks/tools/)


## 2 - Start Inventory app using k8s (Kubernetes)

Now as we have a k8s cluster and nodes we need to start our application using k8s (kubectl)

#### First and foremost create a base64 version of you .env file

There are two methods for this

 1 - Use the website [base64encode](https://www.base64encode.org/) and copy your `.env content and paste it and get a base64 encoded string`

 2 - Use the cli if you'r using `macos` copy the .env content

```bash
base64 < .env
```
This generates a Base64-encoded version of your .env file.

----------

- Go to ops folder in the root directory
- To Start the deployment by using kubectl, run these command

```bash
kubectl apply -f deployment-mongo.yaml
kubectl apply -f secret.yaml
kubectl apply -f deployment.yaml
```

---

## 3. Expose Your Application Using Kubernetes Gateway API
`Perform the below steps if you have a kubernetes cluster provided by any cloud provider`

- To make the application accessible over the `internet` we need the Kubernetes Gateway API controller.
- We will be using `envoy gateway`

1 - Install Envoy Gateway Controller
```bash
kubectl apply --server-side -f https://github.com/envoyproxy/gateway/releases/download/v1.10.1/install.yaml 
```

2 - After this command Run these Gateway command as well

```bash
kubectl apply -f gateway_class.yaml
kubectl apply -f gateway.yaml
kubectl apply -f httproute.yaml
```

----

## 3  Get the External Ip Address 

- To find the external ip use this command and get the address

```bash
kubectl get geteway
```

---

## 4 Access Your Application

#### `Visit the ip address by using http not https`
```
http://<External-Ip>
```
`Important: Use http:// rather than https:// unless you have configured TLS certificates and HTTPS listeners on your Gateway.`



