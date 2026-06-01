const axios = require('axios');
const readline = require('readline');

// ==================== [ CONFIGURATION ] ====================

const DISCORD_TOKEN = 'YOUR_DISCORD_TOKEN_HERE'; 


const DELAY_BETWEEN_MESSAGES = 4; 
// ==============================================================

const DISCORD_API = 'https://discord.com/api/v9';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const headers = {
    'Authorization': DISCORD_TOKEN,
    'Content-Type': 'application/json',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};


async function getFriends() {
    try {
        console.log('[*] Fetching your friends list...');
        const response = await axios.get(`${DISCORD_API}/users/@me/relationships`, { headers });
        const friends = response.data.filter(user => user.type === 1); // ØªÛ•Ù†ÛŽ Ù‡Û•Ú¤Ø§Ù„ÛŽÙ† Ø¯Ø±ÙˆØ³Øª
        return friends;
    } catch (error) {
        console.error('[-] Failed to fetch friends. Check your token!', error.message);
        return [];
    }
}


async function sendDirectMessage(userId, username, message) {
    try {
        const dmChannel = await axios.post(`${DISCORD_API}/users/@me/channels`, { recipient_id: userId }, { headers });
        const channelId = dmChannel.data.id;

        await axios.post(`${DISCORD_API}/channels/${channelId}/messages`, { content: message }, { headers });
        console.log(`[+] Message sent successfully to: ${username}`);
        return true;
    } catch (error) {
        if (error.response && error.response.status === 429) {
            const retryAfter = error.response.data.retry_after || 5;
            console.log(`[-] Rate limited! Waiting for ${retryAfter} seconds...`);
            await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
            return await sendDirectMessage(userId, username, message);
        }
        console.error(`[-] Could not send message to ${username}:`, error.message);
        return false;
    }
}


async function main() {
    if (DISCORD_TOKEN === 'YOUR_DISCORD_TOKEN_HERE' || !DISCORD_TOKEN) {
        console.log('[-] Please put your Discord token inside the code first!');
        rl.close();
        process.exit();
    }


    rl.question('[?] Put Your Message Here: ', async (userInputMessage) => {
        if (!userInputMessage || userInputMessage.trim() === "") {
            console.log('[-] Message cannot be empty. Exiting.');
            rl.close();
            return;
        }

        const friends = await getFriends();
        console.log(`[+] Total friends found: ${friends.length}`);

        if (friends.length === 0) {
            console.log('[-] No friends found or token is invalid.');
            rl.close();
            return;
        }

        console.log('[*] Starting to send messages...\n');

        for (let i = 0; i < friends.length; i++) {
            const friend = friends[i].user;
            console.log(`[${i + 1}/${friends.length}] Sending to ${friend.username}...`);
            
            await sendDirectMessage(friend.id, friend.username, userInputMessage.trim());
            
 
            if (i < friends.length - 1) {
                await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_MESSAGES * 1000));
            }
        }

        console.log('\n[ðŸŽ‰] Done! Message has been sent to all friends!');
        rl.close();
    });
}

main();
