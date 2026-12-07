
import express from "express";
import cors from "cors";
import fs from "fs";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

// Load the conversation flow
const convo = JSON.parse(
    fs.readFileSync(
        new URL("./data/einstein_conversation.json", import.meta.url),
        "utf-8"
    )
);

const app = express();
const port = process.env.PORT || 3000;

// Security headers
app.use(helmet());

// Restrict which frontend can access the backend.
// Configure FRONTEND_URL when deploying.
const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map(origin => origin.trim())
    : ["http://localhost:5173"];

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"]
}));

// Limit incoming JSON request size
app.use(express.json({ limit: "10kb" }));

// Rate limit chat messages
const messageLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        error: "Too many messages. Please try again in a minute."
    }
});

// Transforms nodeId into the shape the frontend needs
function buildReply(nodeId, prefix = "") {
    const node = convo.nodes[nodeId];

    return {
        nodeId,
        message: prefix ? `${prefix} ${node.text}` : node.text,
        options: node.options.map((o) => o.label),
        end: node.end ?? false,
    };
}

app.get("/", (req, res) => {
    res.send("Hello I am Einstein!");
});

// Start of the conversation
app.get("/api/start", (req, res) => {
    res.json(buildReply(convo.start));
});

// Client sends the current node and user choice
app.post("/api/message", messageLimiter, (req, res) => {
    const { nodeId, text } = req.body ?? {};

    // Validate input types and lengths
    if (
        typeof nodeId !== "string" ||
        nodeId.length === 0 ||
        nodeId.length > 100 ||
        typeof text !== "string" ||
        text.length === 0 ||
        text.length > 200
    ) {
        return res.status(400).json({
            error: "Invalid message. Please provide a valid choice."
        });
    }

    const current = convo.nodes[nodeId];

    // Unknown conversation node
    if (!current) {
        return res.status(400).json({
            error: "Invalid conversation node."
        });
    }

    const input = text.trim().toLowerCase();

    // Match either label or number
    const choice = current.options.find(
        (o, i) => o.label.toLowerCase() === input || String(i + 1) === input
    );

    if (choice) {
        return res.json(buildReply(choice.next));
    }

    // No match, using the fallback
    return res.json(buildReply(convo.fallback.next, convo.fallback.text));
});

// Handle invalid JSON and other errors safely
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            error: "Invalid JSON request."
        });
    }

    console.error("Server error:", err.message);

    return res.status(500).json({
        error: "An internal server error occurred."
    });
});

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        error: "Endpoint not found."
    });
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
