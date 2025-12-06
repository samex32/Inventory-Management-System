PharmaTrack Pro Inventory System 🏥

A professional, single-file inventory management system designed for modern pharmacies. Built with HTML5, Tailwind CSS, and Google Firebase.

🚀 Features

Real-time Dashboard: Track total inventory value, item counts, and critical stock alerts instantly.

Stock Control: Dedicated workflow for Inbound (Suppliers/Returns) and Outbound (Sales/Damages) stock movements.

Role-Based Access:

Admin: Full access + Delete privileges.

Staff/Pharmacist: Manage stock and view reports (Read-only delete).

Audit Logging: Detailed history tracking of every action (Who, What, When) with CSV export.

Mobile Responsive: Fully functional on mobile devices with a slide-out navigation menu.

Secure: Data persists in the cloud via Firebase Firestore.

🛠️ Setup Instructions

1. Prerequisites

You need a free Firebase Project to run this application.

Go to Firebase Console.

Create a new project.

Database: Enable Firestore Database (Select "Start in Test Mode").

Auth: Enable Authentication (Select "Anonymous" Sign-in).

2. Configuration

Open index.html in a text editor (Notepad, VS Code, etc.) and locate the configuration block around line 242:

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  // ... other keys
};


Replace the placeholder config with your actual Firebase Web App configuration keys found in your Project Settings.

3. Deployment (GitHub Pages)

Upload index.html and this README.md to your GitHub repository.

Go to Settings > Pages.

Under Branch, select main (or master) and click Save.

Your app will be live at https://<username>.github.io/<repository-name>/.

📱 Usage Guide

First Login

Open the app link.

Enter a Username (e.g., Admin) and Password.

Select Role: Administrator.

Click Access System. The account will be created automatically if it doesn't exist.

Adding Inventory

Navigate to the Inventory List and click "+ New Product". Set your minimum stock levels to trigger alerts.

📄 License

Private Property of Best of All Pharmacy.
