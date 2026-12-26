## Activity 1: Understanding the project
**Prompt:** Explain the structure of this project and how server.js connects to MongoDB.
**How it helped:** Listed the files and traced the connection from .env to mongoose.connect.
**What I verified:** Checked server.js and db.js. Found that models/index.js is not imported yet, so the models aren't loaded by the running server.
**Outcome:** Understood the startup order: load .env, connect to MongoDB, start Express.