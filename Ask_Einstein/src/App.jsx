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
    <h1 className="p-4 bg-black text-white lg:text-6xl text-4xl text-center">AskEinstein?</h1>
        <div className="flex-col w-full justify-items-center py-8 dark:text-white text-sm">
            <div className="message-container flex-col border-2 border-black lg:w-1/2 w-11/12 lg:h-125 h-120 overflow-y-auto overflow-x-clip bg-main_dark/20 dark:bg-main_light/20 dark:border-white">
                {history.map((m, i) => (<>
                            {m.sender === "user" ? <>
                                <div className="justify-items-end ">
                                    <div key={i} className="max-w-2/3 m-2 border-2 border-black p-2 rounded-b-2xl rounded-tl-2xl dark:bg-main_dark bg-main_light">
                                        <strong>You:</strong> {m.text}
                                    </div>
                                </div>
                            </>:<>
                                <div className="">
                                    <div key={i} className="max-w-2/3 w-fit m-2 border-2 border-black p-2 rounded-b-2xl rounded-tr-xl dark:bg-main_dark bg-main_light">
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
                            className="p-1 border-2 border-black dark:bg-main_dark bg-main_light rounded-b-2xl rounded-tr-xl hover:font-bold hover:border-4 animate-bounce"
                            onClick={() => MessageHandler(label)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                )}
                {/* Loading animation which pulses three dots when isLoading is true */}
                {isLoading && (
                        <div className="w-fit m-2 border-2 border-black p-2 gap-1 rounded-2xl flex justify-items-center bg-main_dark">
                            <span className="size-3 animate-pulse rounded-full bg-black dark:bg-main_light"></span>
                            <span className="size-3 animate-pulse rounded-full bg-black dark:bg-main_light [animation-delay:0.2s]"></span>
                            <span className="size-3 animate-pulse rounded-full bg-black dark:bg-main_light [animation-delay:0.4s]"></span>
                        </div>
                )}
            </div>

            <div className="lg:w-1/2 w-11/12 flex lg:gap-10 gap-2 py-2">
                <input 
                    className="border-2 grow w-1/2 lg:w-1/3 max-h-10 bg-main_light dark:bg-main_dark" type="search" 
                    placeholder={ended ? "Conversation ended, press Restart" : "  Type (max 100)"}
                    value={message} 
                    disabled ={ended}
                    onChange={(e)=>{setMessage(e.target.value)}}
                    onKeyDown={handleKeyDown}
                    maxLength={100}
                />
                <div className="flex lg:gap-2 gap-0.5">
                    <button 
                        className="dark:dark:bg-main_dark text-black bg-main_light lg:p-2 p-2 border-2 
                        dark:border-white dark:text-white rounded-2xl 
                        hover:font-bold hover:border-4 lg:px-4 active:font-bold active:border-4" 
                        onClick={() => MessageHandler()}>Send</button>
                    <button 
                        className="dark:dark:bg-main_dark text-black bg-main_light lg:p-2 p-2 border-2 
                        dark:border-white dark:text-white rounded-2xl 
                        hover:font-bold hover:border-4 lg:px-4 
                        active:font-bold active:border-4"
                        onClick={startConversation}>Reset</button>
                </div>
            </div>
            
        </div>
    </>
    );
};

export default App