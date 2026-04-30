# TripandThrill Data Engine

Welcome to the TripandThrill Data Engine! This folder contains three extremely powerful but simple-to-use tools that manage the data for your platform. You don't need to be a programmer to use them.

Here is exactly how to use each tool.

---

## 1. BookMyShow Crawler (`bms-crawl.js`)
**What it does:** It acts like a robot that visits a BookMyShow activity page and automatically copies everything: the title, the beautiful images, the price, the location, and even the exact Google Maps coordinates. It then saves all of this directly into your TripandThrill database.

**How to use it:**
1. Open your terminal (or command prompt) inside this folder.
2. Find the BookMyShow link you want to copy.
3. Type this command and press Enter (replace the link with your actual link):
   ```bash
   node bms-crawl.js "https://in.bookmyshow.com/activities/your-activity-link"
   ```
4. **What not to do:** Don't run it without the quotes around the link if the link has strange characters. Don't close the browser window that pops up automatically—it needs to stay open so the robot can see the page!

---

## 2. Date Expiry Manager (`date-expiry.js`)
**What it does:** It checks every single event you have saved in your database. If it sees that an event's date has passed (e.g., an event happened yesterday), it automatically marks it as "Inactive" so customers can no longer see or book it.

**How to use it:**
1. Open your terminal inside this folder.
2. Type this command and press Enter:
   ```bash
   node date-expiry.js
   ```
3. That's it! It will print out a list of exactly which events it deactivated.
4. **What not to do:** You don't need to provide any links. Just run it as is. It's safe to run this every single morning!

---

## 3. AI Text Analyzer (`embeddings.js`)
**What it does:** This tool uses OpenAI's AI brain to convert text (like an activity description) into "embeddings" (a list of numbers). This is used to power your AI recommendations so the system understands what the text actually means.

**How to use it:**
1. Open your terminal inside this folder.
2. Type this command and press Enter (replace the text inside the quotes):
   ```bash
   node embeddings.js "Your text goes here"
   ```
3. It will generate the AI data and save it in a file called `embeddings_384_node.json`.
4. **What not to do:** Don't forget the quotation marks `" "` around your text.

---

### Basic Setup (If you ever move this folder)
If you ever download this folder to a new computer, you need to set it up before running the commands above:
1. Make sure you have Node.js installed on your computer.
2. Open terminal in this folder and type `npm install` and press Enter.
3. Make sure you have your secret `.env` file inside this folder with your Supabase and OpenAI keys. (Never share the `.env` file with anyone!)
