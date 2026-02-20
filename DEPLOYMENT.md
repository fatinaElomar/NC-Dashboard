# Deployment Guide: Patient Management System

This guide outlines the steps to deploy your Patient Management System to the cloud.

## Recommended Hosting: Render.com (Simple & Fast)

Render is one of the easiest ways to deploy Node.js applications.

### Steps to Deploy on Render
1. **GitHub/GitLab**: Push your code to a repository (GitHub or GitLab).
2. **Create New Web Service**: Log in to [Render](https://render.com/), click "New" > "Web Service", and connect your repository.
3. **Configuration**:
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. **Data Persistence (CRITICAL)**:
   > [!IMPORTANT]
   > Since this app uses Excel files as a database, you MUST use a **Persistent Disk** on Render (available in the paid tier). 
   - If using the free tier, your patient data will be **deleted** every time the server restarts or you redeploy code.
   - For a production system, it is highly recommended to migrate the Excel data to a real database (like MongoDB or PostgreSQL).

---

## Deployment via Docker (Advanced)

If you have a VPS (DigitalOcean, AWS, etc.), you can use Docker.

1. **Build the image**:
   ```bash
   docker build -t patient-system .
   ```
2. **Run the container**:
   ```bash
   docker run -p 3001:3001 -v $(pwd)/data:/app/data patient-system
   ```
   *(Note: Ensure you mount a volume to preserve your `.xlsx` files)*

---

## Production Checklist
- [ ] Set `PORT` environment variable.
- [ ] Secure your server with HTTPS.
- [ ] Regularly backup your `*.xlsx` files.
- [ ] Change the default `admin123` password immediately after deployment.
