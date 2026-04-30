require("dotenv").config();
const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY
);

// Dynamically get today's date in YYYY-MM-DD format based on local time
const TODAY = new Date().toISOString().split('T')[0];

async function purgeExpired() {
    console.log(`🚀 Starting Date Expiry Purge (Today: ${TODAY})\n`);

    // Fetch all active activities to check if they should be deactivated
    let { data: activities, error } = await supabase
        .from('activities')
        .select('id, name, availability, active');

    if (error) {
        console.error("❌ Error fetching activities:", error);
        return;
    }

    console.log(`Checking ${activities.length} activities...`);

    let deactivationCount = 0;
    let activationCount = 0;
    let errorCount = 0;

    for (const activity of activities) {
        let shouldBeActive = activity.active;

        if (activity.availability &&
            activity.availability.type === 'event' &&
            Array.isArray(activity.availability.dates) &&
            activity.availability.dates.length > 0) {

            // Find latest date in the event list
            const dates = activity.availability.dates.map(d => d.date).sort();
            const latestDate = dates[dates.length - 1];

            if (latestDate < TODAY) {
                shouldBeActive = false;
            } else {
                shouldBeActive = true;
            }
        } else if (activity.availability && activity.availability.type === 'recurring') {
            // Recurring events are generally kept active
            shouldBeActive = true;
        }

        // Only update if the status changed
        if (activity.active !== shouldBeActive) {
            const { error: updErr } = await supabase
                .from('activities')
                .update({ active: shouldBeActive })
                .eq('id', activity.id);

            if (updErr) {
                console.error(`   ❌ Failed to update ${activity.name} (${activity.id}):`, updErr.message);
                errorCount++;
            } else {
                if (shouldBeActive === false) {
                    console.log(`   🔴 Deactivated: ${activity.name} (ID: ${activity.id})`);
                    deactivationCount++;
                } else {
                    console.log(`   🟢 Reactivated: ${activity.name} (ID: ${activity.id})`);
                    activationCount++;
                }
            }
        }
    }

    console.log('\n' + '─'.repeat(40));
    console.log(`✅ Expiry Check Completed!`);
    console.log(`   - Deactivated (Expired): ${deactivationCount}`);
    console.log(`   - Reactivated (Valid): ${activationCount}`);
    console.log(`   - Errors: ${errorCount}`);
    console.log('─'.repeat(40));
}

purgeExpired().catch(console.error);
