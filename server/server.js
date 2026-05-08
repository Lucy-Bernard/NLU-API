// Entry point: configures and starts the Express server and routes.
import express from "express";
import dotenv from "dotenv";
dotenv.config();

// routers
import propertiesRouter from "./routes/properties.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use("/api/properties", propertiesRouter);

app.get("/", (req, res) => {
  res.send("NLU API is running");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
