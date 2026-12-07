import { useEffect, useState} from "react";

const API = "http://localhost:3000"
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function App() {

    const [message, setMessage] = useState("");
    const [history, setHistory] = useState([]);
    const [nodeId, setNodeId] = useState(null);
    const [options, setOptions] = useState([]);
    const [ended, setEnded] = useState(null);
    const [isLoading, setIsLoading] = useState(true)

    const startConversation = async () => {
        setIsLoading(true)
        try {
            const response = await fetch(`${API}/api/start`);
            const data = await response.json();
            await sleep(1000);
            setNodeId(data.nodeId);
            setOptions(data.options);
            setEnded(false);
            setHistory([{sender: "bot", text: data.message}]);
        } catch (err) {
            setHistory([{sender: "bot", text: `Couldn't reach the server: ${err.message}`}]);
        } finally {
            setIsLoading(false);
        }
    }

    // Run once on first load
    useEffect(() => {
        startConversation();
    }, []);

    // Sends a choice to the server
    const MessageHandler = async (text = message) => {
        if (!text.trim()) return;

        // Add user's message to chat, using the rest operator to copy existing messages
        setHistory((prev) => [...prev, { sender: "user", text: text }]);

        //this clears the input box after sending
        setMessage("");
        setIsLoading(true);

        try {
            // Send current node and user's choice to backend
            const response = await fetch(`${API}/api/message`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({nodeId, text}),
            });

            const data = await response.json();
            await sleep(1500);

            // Move to next node and add bot's reply
            setNodeId(data.nodeId);
            setOptions(data.options);
            setEnded(data.end);
            setHistory((prev) => [...prev, {sender: "bot", text: data.message}]);
        } catch (err) {
            setHistory((prev) => [...prev, {sender: "bot", text: `Error: ${err.message}`}])
        } finally {
            setIsLoading(false);
        }
    };

    // Bound the enter key to submit whatever is in input box
    // Bound delete to clearing the chat
    const handleKeyDown = (e) => {
        if (e.key === "Enter") {
            MessageHandler()
        }
        if (e.key === "Delete") {
            startConversation()
        }
    };
    

    return(
    <>
    <h1 className="font-bold p-2 bg-black text-white lg:text-6xl text-3xl text-center">AskEinstein?</h1>
        <div className="flex-col w-full justify-items-center py-16 bg-[url(assets/transparent-doodles.png)] dark:bg-[url(assets/transparent-doodles-white.png)] dark:bg-mist-900">
            <div className="message-container flex-col border-2 lg:w-1/2 w-5/6 lg:h-125 h-110 overflow-y-scroll bg-white dark:bg-mist-600">
                {history.map((m, i) => (<>
                            {m.sender === "user" ? <>
                                <div className="justify-items-end">
                                    <div key={i} className="max-w-2/3 m-2 border-2 p-2 rounded-2xl">
                                        <strong>You:</strong> {m.text}
                                    </div>
                                </div>
                            </>:<>
                                <div className="">
                                    <div key={i} className="max-w-2/3 m-2 border-2 p-2 rounded-2xl">
                                        <strong>Einstein:</strong> {m.text}
                                    </div>
                                </div>
                            </>}
                        </>
                ))}
                {/* Options buttons for current node */}
                {!ended && !isLoading && (
                    <div className="w-2/3 flex flex-wrap gap-2 py-1 m-2 text-sm">
                        {options.map((label) => (
                            <button
                            key={label}
                            className="p-1 border-2 hover:bg-blue-50 hover:dark:bg-mist-500"
                            onClick={() => MessageHandler(label)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                )}
                {/* Loading animation which pulses three dots when isLoading is true */}
                {isLoading && (
                        <div className="w-fit mx-2 border-2 p-2 gap-1 rounded-2xl flex justify-items-center">
                            <span className="size-3 animate-pulse rounded-full bg-black"></span>
                            <span className="size-3 animate-pulse rounded-full bg-black [animation-delay:0.2s]"></span>
                            <span className="size-3 animate-pulse rounded-full bg-black [animation-delay:0.4s]"></span>
                        </div>
                )}
            </div>

            <div className="lg:w-1/2 w-5/6 flex lg:gap-10 gap-2 py-2">
                <input 
                    className="border-2 grow w-1/2 lg:w-1/3 bg-white dark:bg-mist-600" type="search" 
                    placeholder={ended ? "Conversation ended, press Restart" : "Or type (max 100)"}
                    value={message} 
                    disabled ={ended}
                    onChange={(e)=>{setMessage(e.target.value)}}
                    onKeyDown={handleKeyDown}
                    maxLength={100}
                />
                <div className="flex lg:gap-2 gap-0.5">
                    <button className="bg-white dark:dark:bg-mist-600 lg:p-2 p-1 border-2 rounded-2xl hover:bg-blue-50 hover:dark:bg-mist-500 lg:px-4 px-2" onClick={() => MessageHandler()}>Enter</button>
                    <button className="bg-white dark:dark:bg-mist-600 lg:p-2 p-1 border-2 rounded-2xl hover:bg-blue-50 hover:dark:bg-mist-500" onClick={startConversation}>Restart</button>
                </div>
            </div>
            
        </div>
        <footer className="text-center font-bold border-t-2">&copy;2026 Group-19 Project Ask_Einstein</footer>
    </>
    );
};

export default App