require('dotenv').config();
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

puppeteer.use(StealthPlugin());

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY
);

const BRAVE_PATH = 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe';
const useBrave = fs.existsSync(BRAVE_PATH);

const TARGET_URL = process.argv[2] || null;
const BMS_AGENCY_ID = '62a2ebf3-1968-45ba-a94f-1d8955064c6a';

const CITY_STATE_MAP = {
    'Mumbai': 'Maharashtra', 'Thane': 'Maharashtra', 'Pune': 'Maharashtra',
    'Navi Mumbai': 'Maharashtra', 'Alibaug': 'Maharashtra',
    'Lonavala': 'Maharashtra', 'Mahabaleshwar': 'Maharashtra', 'Nashik': 'Maharashtra',
    'Aurangabad': 'Maharashtra', 'Nagpur': 'Maharashtra', 'Dharavi': 'Maharashtra',
    'Delhi': 'Delhi', 'Delhi-NCR': 'Delhi',
    'Noida': 'Uttar Pradesh', 'Greater Noida': 'Uttar Pradesh',
    'Ghaziabad': 'Uttar Pradesh', 'Agra': 'Uttar Pradesh',
    'Varanasi': 'Uttar Pradesh', 'Lucknow': 'Uttar Pradesh', 'Kanpur': 'Uttar Pradesh',
    'Gurugram': 'Haryana', 'Gurgaon': 'Haryana', 'Faridabad': 'Haryana',
    'Chandigarh': 'Chandigarh',
    'Bangalore': 'Karnataka', 'Bengaluru': 'Karnataka',
    'Mysore': 'Karnataka', 'Mysuru': 'Karnataka',
    'Hubli': 'Karnataka', 'Belgaum': 'Karnataka', 'Mangalore': 'Karnataka', 'Mangaluru': 'Karnataka',
    'Chennai': 'Tamil Nadu', 'Coimbatore': 'Tamil Nadu',
    'Hyderabad': 'Telangana', 'Warangal': 'Telangana',
    'Visakhapatnam': 'Andhra Pradesh', 'Vijayawada': 'Andhra Pradesh',
    'Kochi': 'Kerala',
    'Kolkata': 'West Bengal', 'Bhubaneswar': 'Odisha',
    'Ahmedabad': 'Gujarat', 'Surat': 'Gujarat', 'Vadodara': 'Gujarat',
    'Rajkot': 'Gujarat', 'Bhavnagar': 'Gujarat',
    'Jaipur': 'Rajasthan', 'Jodhpur': 'Rajasthan', 'Udaipur': 'Rajasthan',
    'Kota': 'Rajasthan', 'Ajmer': 'Rajasthan',
    'Indore': 'Madhya Pradesh', 'Bhopal': 'Madhya Pradesh',
    'Patna': 'Bihar', 'Ranchi': 'Jharkhand',
    'Amritsar': 'Punjab', 'Srinagar': 'Jammu & Kashmir',
    'Goa': 'Goa', 'Panaji': 'Goa',
    'Dehradun': 'Uttarakhand', 'Haridwar': 'Uttarakhand',
    'Rishikesh': 'Uttarakhand', 'Shimla': 'Himachal Pradesh',
    'Manali': 'Himachal Pradesh', 'Dharamsala': 'Himachal Pradesh',
};

function getState(city) {
    if (!city) return 'Karnataka';
    const match = Object.keys(CITY_STATE_MAP).find(c => city.toLowerCase().includes(c.toLowerCase()));
    return match ? CITY_STATE_MAP[match] : 'Karnataka';
}

async function scrapeBMSActivity(page, url) {
    console.log(`🔍 Scraping: ${url}`);
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await new Promise(r => setTimeout(r, 5000));

        return await page.evaluate(() => {
            const getMeta = (name) => {
                let el = document.querySelector(`meta[name="${name}"]`) || document.querySelector(`meta[property="${name}"]`);
                return el ? el.getAttribute('content') : null;
            };

            const title = document.querySelector('h1')?.innerText?.trim() || getMeta('og:title');
            const ogImage = getMeta('og:image');
            const metaDesc = getMeta('description') || getMeta('og:description');

            let description = metaDesc;
            const eventDescEl = document.querySelector('.event-description');
            if (eventDescEl) description = eventDescEl.innerText.trim();

            let images = [];
            if (ogImage && !ogImage.includes('og-default')) images.push(ogImage);
            
            document.querySelectorAll('img').forEach(img => {
                const src = img.src || img.dataset.src || '';
                if (src.includes('bmscdn.com') && (src.includes('banner') || src.includes('media-desktop') || src.includes('et00'))) {
                   if (!src.includes('synopsis') && !src.includes('like_icon')) {
                        images.push(src);
                   }
                }
            });
            images = [...new Set(images)].slice(0, 5);

            const priceText = document.body.innerText.match(/₹\s*([\d,]+)\s*onwards/i)?.[1] || '';
            const priceVal = parseInt(priceText.replace(/,/g, '')) || null;

            let venue = null;
            const happeningAt = metaDesc?.match(/happening at ([^.]+?)(?:\.|$)/i);
            if (happeningAt) venue = happeningAt[1].trim();

            let city = null;
            const inCityMatch = metaDesc?.match(/\bin ([A-Za-z][^on]+?) on BookMyShow/i);
            if (inCityMatch) city = inCityMatch[1].trim();

            let lat = null, lng = null, address = null;
            const jsonLdScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
            for (const s of jsonLdScripts) {
                try {
                    const ld = JSON.parse(s.innerText);
                    const loc = ld.location || ld.place;
                    if (loc) {
                        venue = venue || loc.name;
                        address = loc.address?.streetAddress || (typeof loc.address === 'string' ? loc.address : null);
                        if (loc.geo) {
                            lat = parseFloat(loc.geo.latitude);
                            lng = parseFloat(loc.geo.longitude);
                        }
                    }
                } catch(e) {}
            }

            // Extract from DOM anchors if JSON-LD fails
            if (!lat || !lng) {
                const mapAnchors = Array.from(document.querySelectorAll('a[href*="maps.google"], a[href*="goo.gl/maps"]'));
                for (const a of mapAnchors) {
                    const href = a.href || '';
                    const m = href.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || href.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/) || href.match(/[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/);
                    if (m) {
                        lat = parseFloat(m[1]);
                        lng = parseFloat(m[2]);
                    }
                    const linkText = a.innerText?.trim();
                    if (!venue && linkText && linkText.length > 3) venue = linkText;
                }
            }

            return { name: title, description, images, price: priceVal, venue, city, address, lat, lng };
        });
    } catch (err) {
        console.error(`❌ Error scraping ${url}:`, err.message);
        return null;
    }
}

async function fetchMissingUrls() {
    console.log("Fetching BookMyShow activities from DB to refresh...");
    const { data } = await supabase
        .from('activities')
        .select('id, source')
        .ilike('source', '%bookmyshow.com%');
    return data || [];
}

async function main() {
    const urlsToProcess = TARGET_URL ? [{ source: TARGET_URL }] : await fetchMissingUrls();
    
    if (urlsToProcess.length === 0) {
        console.log("No URLs to process.");
        return;
    }

    const browser = await puppeteer.launch({
        headless: false,
        executablePath: useBrave ? BRAVE_PATH : undefined,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    for (const item of urlsToProcess) {
        if (!item.source) continue;
        console.log('─'.repeat(50));
        
        const scraped = await scrapeBMSActivity(page, item.source);

        if (!scraped || !scraped.name) {
            console.log(`⚠️ Failed to scrape data for ${item.source}`);
            continue;
        }

        console.log(`✅ Scraped: ${scraped.name} | Price: ${scraped.price} | Venue: ${scraped.venue}`);

        const state = getState(scraped.city || scraped.venue);

        const payload = {
            agency_id: BMS_AGENCY_ID,
            name: scraped.name,
            slug: scraped.name.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, '-'),
            description: scraped.description,
            category: ['Activities'],
            images: scraped.images,
            price: scraped.price ? { base: scraped.price, currency: 'INR' } : null,
            location: {
                venue_name: scraped.venue,
                city: scraped.city || 'Bangalore',
                address: scraped.address || scraped.venue,
                state: state,
                country: 'India',
                lat: scraped.lat,
                lng: scraped.lng
            },
            source: item.source,
            agency_name: 'BookMyShow',
            active: true,
            updated_at: new Date().toISOString()
        };

        const { data: upserted, error } = await supabase
            .from('activities')
            .upsert([payload], { onConflict: 'slug' })
            .select();

        if (error) console.error(`❌ DB Error for ${scraped.name}:`, error.message);
        else console.log(`💾 Upserted into DB (ID: ${upserted[0].id})`);

        await new Promise(r => setTimeout(r, 2000));
    }

    await browser.close();
    console.log('\n🏁 Finished!');
}

main().catch(console.error);
