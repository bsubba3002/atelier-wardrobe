// Pure logic: outfit building, swaps, scoring, listings, social text.
const L=(function(){const exports={};"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.swapItem = exports.WEEK_OCCASIONS = exports.slug = exports.eligible = exports.emptyPlan = exports.cap = exports.daysAgo = exports.CONDITIONS = exports.AGE_GROUPS = exports.GENDERS = exports.DAYS = exports.CATEGORIES = exports.OCCASIONS = void 0;
exports.fitsTarget = fitsTarget;
exports.matchesGenderFilter = matchesGenderFilter;
exports.colourScore = colourScore;
exports.suggestOutfit = suggestOutfit;
exports.sellCandidates = sellCandidates;
exports.suggestPrice = suggestPrice;
exports.generateListing = generateListing;
exports.generateSocial = generateSocial;
exports.purchase = purchase;
exports.simulateSale = simulateSale;
exports.markWorn = markWorn;
exports.autoPlanWeek = autoPlanWeek;
exports.swapCandidates = swapCandidates;
exports.removeSample = removeSample;
exports.setupAccount = setupAccount;
exports.addProfile = addProfile;
exports.deleteProfile = deleteProfile;
exports.migrate = migrate;
exports.extraSampleItems = extraSampleItems;
exports.extraSampleListings = extraSampleListings;
exports.seedState = seedState;
exports.OCCASIONS = ['work', 'casual', 'gym', 'party', 'holiday'];
exports.CATEGORIES = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory'];
exports.DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
exports.GENDERS = ['Women', 'Men', 'Unisex', 'Girls', 'Boys', 'All genders'];
exports.AGE_GROUPS = ['Child', 'Teenager', 'Adult'];
exports.CONDITIONS = ['New with tags', 'Like new', 'Very good', 'Good', 'Fair'];
const NEUTRALS = ['black', 'white', 'grey', 'navy', 'beige', 'denim', 'cream', 'tan'];
const daysAgo = (today, n) => { const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
exports.daysAgo = daysAgo;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
exports.cap = cap;
const byWorn = (a, b) => { var _a, _b; return ((_a = a.lastWorn) !== null && _a !== void 0 ? _a : '0000').localeCompare((_b = b.lastWorn) !== null && _b !== void 0 ? _b : '0000'); };
const emptyPlan = () => Object.fromEntries(exports.DAYS.map(d => [d, { outfitId: null, worn: false }]));
exports.emptyPlan = emptyPlan;
/** Planner rule: an item fits if its age group matches and its category suits the person. Unisex / All genders suit everyone; items with no category set (older data) are not excluded. */
function fitsTarget(i, t) {
    const ageOk = t.ageGroup === 'any' || !i.ageGroup || i.ageGroup === t.ageGroup;
    const g = i.gender;
    const genderOk = t.gender === 'any' || t.gender === 'All genders' || !g || g === t.gender || g === 'Unisex' || g === 'All genders';
    return ageOk && genderOk;
}
const eligible = (items, t) => items.filter(i => fitsTarget(i, t));
exports.eligible = eligible;
/** Browse filter (wardrobe/marketplace): choosing "Women" also shows Unisex and All-genders pieces. */
function matchesGenderFilter(g, f) {
    if (!f || f === 'any')
        return true;
    if (!g)
        return false;
    return g === f || g === 'Unisex' || g === 'All genders';
}
function colourScore(items) {
    const bold = new Set(items.map(i => i.colour.toLowerCase()).filter(c => !NEUTRALS.includes(c)));
    return Math.max(0, 100 - Math.max(0, bold.size - 1) * 30);
}
function suggestOutfit(items, occasion, seed = 0, target) {
    const pool = (target ? (0, exports.eligible)(items, target) : items).filter(i => i.occasions.includes(occasion) && !i.forSale);
    const pick = (c) => { const l = pool.filter(i => i.category === c).sort(byWorn); return l.length ? l[seed % l.length] : undefined; };
    const dress = (occasion === 'party' || occasion === 'holiday') && seed % 2 === 0 ? pick('dress') : undefined;
    const chosen = dress ? [dress, pick('shoes')] : [pick('top'), pick('bottom'), pick('shoes')];
    if (occasion !== 'gym')
        chosen.push(pick('outerwear'));
    if (occasion === 'party' || occasion === 'work' || occasion === 'holiday')
        chosen.push(pick('accessory'));
    const out = chosen.filter((x) => !!x);
    const score = out.length ? colourScore(out) : 0;
    return { items: out, score, reason: out.length ? `Built from pieces you haven't worn lately, with ${score >= 70 ? 'a balanced palette' : 'a bolder colour mix'}.` : `No matching ${occasion} items yet — add some in your wardrobe, or check the category and age group.` };
}
function sellCandidates(items, today) {
    const cutoff = (0, exports.daysAgo)(today, 180);
    const res = [];
    for (const item of items) {
        if (item.forSale)
            continue;
        if (item.wears === 0)
            res.push({ item, reason: 'Never worn' });
        else if (!item.lastWorn || item.lastWorn < cutoff)
            res.push({ item, reason: 'Not worn in 6+ months' });
        else if (item.wears <= 2)
            res.push({ item, reason: `Only worn ${item.wears} time${item.wears === 1 ? '' : 's'}` });
    }
    return res.sort((a, b) => { var _a, _b; return ((_a = b.item.price) !== null && _a !== void 0 ? _a : 0) - ((_b = a.item.price) !== null && _b !== void 0 ? _b : 0); });
}
/** A rough starting point only: a fraction of the original price you entered. Returns null if no original price is known. */
function suggestPrice(item) {
    if (item.price == null || !(item.price > 0))
        return null;
    const f = item.wears <= 1 ? 0.6 : item.wears <= 5 ? 0.45 : 0.3;
    return Math.max(3, Math.round(item.price * f));
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
exports.slug = slug;
/** Builds an editable DRAFT using only details you entered. Nothing is invented: no condition, fabric, measurements or seller claims. */
function generateListing(item, seller = 'You') {
    var _a;
    const bits = [item.brand, (0, exports.cap)(item.colour), item.name].filter(x => x && x.trim());
    const title = bits.join(' ') + (item.size ? ` – Size ${item.size}` : '');
    const by = item.brand ? ` by ${item.brand}` : '';
    const desc = `${(0, exports.cap)(item.name)} in ${item.colour}${by}${item.size ? `, size ${item.size}` : ''}.${item.condition ? ` Condition: ${item.condition}.` : ''}`;
    const tags = [item.brand ? '#' + (0, exports.slug)(item.brand) : '', '#' + (0, exports.slug)(item.colour) + (0, exports.slug)(item.category), '#preloved', '#secondhandfashion'].filter(Boolean);
    return { id: 'l_' + item.id, itemId: item.id, photoId: item.hasPhoto ? item.id : undefined, seller, status: 'draft', mine: true, emoji: item.emoji, title, description: desc, price: (_a = suggestPrice(item)) !== null && _a !== void 0 ? _a : 0, condition: item.condition, hashtags: tags, gender: item.gender || undefined, ageGroup: item.ageGroup || undefined };
}
function generateSocial(l) {
    const tags = [...l.hashtags, '#ootd', '#wardrobeclearout'];
    return {
        tiktok: { hook: `Clearing my wardrobe: this ${l.title.split('–')[0].trim()} needs a new home ✨`, scenes: [
                '0–3s: Close-up reveal of the piece, text overlay "Wardrobe clear-out day"', '3–8s: Show label, size and fabric details',
                '8–15s: Style it two ways with a quick outfit transition', `15–20s: Text overlay with your price (£${l.price}) — adjust to match your listing`, '20–25s: Call to action — "Link in bio" (simulated)'
            ] },
        instagram: `${l.title} 🤍\nPre-loved and ready for a new wardrobe. Now just £${l.price}.\n\n${tags.join(' ')}`,
        facebook: `Selling: ${l.title} for £${l.price}. ${l.description.split('. ')[0]}. Message me to reserve!`,
        pinterest: { title: `${l.title} | Pre-loved style`, description: `Shop pre-loved fashion: ${l.title} at £${l.price}. ${tags.slice(0, 4).join(' ')}` },
        hashtags: tags,
    };
}
function purchase(s, listingId, today) {
    const l = s.listings.find(x => x.id === listingId);
    if (!l)
        return { state: s, ok: false, message: 'Listing not found.' };
    if (l.status === 'sold')
        return { state: s, ok: false, message: 'Already sold.' };
    if (l.status === 'draft')
        return { state: s, ok: false, message: 'That listing is still a draft.' };
    if (l.mine)
        return { state: s, ok: false, message: "You can't buy your own listing." };
    if (l.price > s.wallet)
        return { state: s, ok: false, message: 'Not enough demo credit.' };
    return { ok: true, message: `Simulated purchase of "${l.title}" — no real payment taken.`, state: { ...s, wallet: s.wallet - l.price, listings: s.listings.map(x => x.id === listingId ? { ...x, status: 'sold' } : x), orders: [{ listingId, title: l.title, price: l.price, date: today }, ...s.orders] } };
}
function simulateSale(s, listingId) {
    const l = s.listings.find(x => x.id === listingId);
    if (!l || !l.mine || l.status !== 'active')
        return s;
    return { ...s, wallet: s.wallet + l.price, listings: s.listings.map(x => x.id === listingId ? { ...x, status: 'sold' } : x), items: s.items.filter(i => i.id !== l.itemId) };
}
function markWorn(s, day, today) {
    const pid = s.activeProfile;
    const plan = s.plans[pid];
    const slot = plan[day];
    const o = s.outfits.find(x => x.id === slot.outfitId);
    if (!o || slot.worn)
        return s;
    return { ...s, plans: { ...s.plans, [pid]: { ...plan, [day]: { ...slot, worn: true } } }, items: s.items.map(i => o.itemIds.includes(i.id) ? { ...i, wears: i.wears + 1, lastWorn: today } : i) };
}
/** Rule-based weekly plan: a different occasion and (where the wardrobe allows) different pieces for each day. No weather or AI involved. */
exports.WEEK_OCCASIONS = ['work', 'gym', 'casual', 'work', 'party', 'holiday', 'casual'];
function autoPlanWeek(s, target) {
    var _a, _b;
    const pid = s.activeProfile;
    const prof = s.profiles.find(p => p.id === pid);
    const t = target !== null && target !== void 0 ? target : { gender: (_a = prof === null || prof === void 0 ? void 0 : prof.gender) !== null && _a !== void 0 ? _a : 'All genders', ageGroup: (_b = prof === null || prof === void 0 ? void 0 : prof.ageGroup) !== null && _b !== void 0 ? _b : 'Adult' };
    const pool = (0, exports.eligible)(s.items.filter(i => i.profileId === pid), t);
    const outfits = s.outfits.filter(o => !(o.profileId === pid && o.id.startsWith('o_auto_')));
    const plan = (0, exports.emptyPlan)();
    const used = new Set();
    exports.DAYS.forEach((d, i) => {
        const occ = exports.WEEK_OCCASIONS[i];
        let r = suggestOutfit(pool, occ, 0);
        for (let seed = 0; seed < 12; seed++) {
            const c = suggestOutfit(pool, occ, seed);
            if (c.items.length && !used.has(c.items.map(x => x.id).sort().join())) {
                r = c;
                break;
            }
        }
        if (!r.items.length)
            return;
        used.add(r.items.map(x => x.id).sort().join());
        const names = r.items.slice(0, 2).map(x => x.name).join(' + ');
        outfits.push({ id: `o_auto_${pid}_${d}`, profileId: pid, name: `${d} · ${(0, exports.cap)(occ)}: ${names}`, occasion: occ, itemIds: r.items.map(x => x.id) });
        plan[d] = { outfitId: `o_auto_${pid}_${d}`, worn: false };
    });
    return { ...s, outfits, plans: { ...s.plans, [pid]: plan } };
}
/** Other garments of the same category that could replace `oldId` in an outfit (suited-to-occasion first, then least recently worn). */
function swapCandidates(items, itemIds, oldId, occasion, all = []) {
    const old = [...items, ...all].find(i => i.id === oldId);
    if (!old)
        return [];
    return items.filter(i => i.category === old.category && i.id !== oldId && !itemIds.includes(i.id) && !i.forSale)
        .sort((a, b) => Number(b.occasions.includes(occasion)) - Number(a.occasions.includes(occasion)) || byWorn(a, b));
}
const swapItem = (itemIds, oldId, newId) => itemIds.map(x => (x === oldId ? newId : x));
exports.swapItem = swapItem;
const cleanPlans = (plans, outfits) => Object.fromEntries(Object.entries(plans).map(([pid, pl]) => [pid, Object.fromEntries(exports.DAYS.map(d => [d, outfits.some(o => o.id === pl[d].outfitId) ? pl[d] : { outfitId: null, worn: false }]))]));
/** Removes the built-in sample garments (and anything that only existed because of them) so only your own clothes remain. */
function removeSample(s) {
    const gone = new Set(s.items.filter(i => i.sample).map(i => i.id));
    const outfits = s.outfits.map(o => ({ ...o, itemIds: o.itemIds.filter(id => !gone.has(id)) })).filter(o => o.itemIds.length > 0);
    return { ...s, items: s.items.filter(i => !i.sample), outfits, plans: cleanPlans(s.plans, outfits), listings: s.listings.filter(l => !(l.mine && l.itemId && gone.has(l.itemId))) };
}
/** v5: first-run account setup. Names the first person (blank keeps the current name) and marks setup as done. Adding partner/family members is done separately with addProfile. */
function setupAccount(s, name) {
    const n = name.trim();
    return { ...s, profiles: s.profiles.map((p, i) => (i === 0 && n ? { ...p, name: n } : p)), setupDone: true };
}
function addProfile(s, name, gender, ageGroup, id = 'p' + Date.now()) {
    return { ...s, profiles: [...s.profiles, { id, name: name.trim(), gender, ageGroup }], plans: { ...s.plans, [id]: (0, exports.emptyPlan)() }, activeProfile: id };
}
/** Deletes a profile with its clothes, outfits, plan and unsold listings of those clothes. The last profile cannot be deleted. */
function deleteProfile(s, id) {
    if (s.profiles.length < 2 || !s.profiles.some(p => p.id === id))
        return s;
    const gone = new Set(s.items.filter(i => i.profileId === id).map(i => i.id));
    const profiles = s.profiles.filter(p => p.id !== id);
    const { [id]: _removed, ...plans } = s.plans;
    return { ...s, profiles, plans, activeProfile: s.activeProfile === id ? profiles[0].id : s.activeProfile, items: s.items.filter(i => i.profileId !== id), outfits: s.outfits.filter(o => o.profileId !== id),
        listings: s.listings.filter(l => !(l.mine && l.itemId && gone.has(l.itemId) && l.status !== 'sold')) };
}
/** Upgrades saved data from any earlier version (1, 2 or 3) to the current shape without losing anything. Items from older versions keep category/age UNSET until you choose them. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function migrate(raw, today = new Date().toISOString().slice(0, 10)) {
    var _a, _b, _c, _d, _e, _f;
    const s = raw;
    if (!Array.isArray(s.profiles) || !s.profiles.length)
        s.profiles = [{ id: 'p1', name: 'Me', gender: 'All genders', ageGroup: 'Adult' }];
    const first = s.profiles[0].id;
    s.activeProfile = s.profiles.some((p) => p.id === s.activeProfile) ? s.activeProfile : first;
    s.items = (_a = s.items) !== null && _a !== void 0 ? _a : [];
    s.outfits = (_b = s.outfits) !== null && _b !== void 0 ? _b : [];
    s.listings = (_c = s.listings) !== null && _c !== void 0 ? _c : [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    s.items.forEach((i) => { if (!i.profileId)
        i.profileId = first; if (i.price === '' || i.price === undefined)
        i.price = null; if (i.gender === undefined)
        i.gender = ''; if (i.ageGroup === undefined)
        i.ageGroup = ''; });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    s.outfits.forEach((o) => { if (!o.profileId)
        o.profileId = first; });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    s.listings.forEach((l) => { if (!l.status)
        l.status = 'active'; });
    if (!s.plans) {
        s.plans = {};
        if (s.plan)
            s.plans[first] = s.plan;
    }
    delete s.plan;
    s.profiles.forEach((p) => { if (!s.plans[p.id])
        s.plans[p.id] = (0, exports.emptyPlan)(); });
    s.social = (_d = s.social) !== null && _d !== void 0 ? _d : [];
    s.orders = (_e = s.orders) !== null && _e !== void 0 ? _e : [];
    s.wallet = (_f = s.wallet) !== null && _f !== void 0 ? _f : 200;
    if (s.setupDone === undefined)
        s.setupDone = s.profiles.length > 1;
    // v4: older saved data only has adult women's/unisex samples. Add the Men/Boys/Girls/Teenager/Child samples ONCE, and only if the user still has sample clothes (if they removed them, they stay removed).
    if (!s.samplesV4) {
        s.samplesV4 = true;
        const anchor = s.items.find((i) => i.sample);
        if (anchor) {
            const have = new Set(s.items.map((i) => i.id));
            s.items.push(...extraSampleItems(today, anchor.profileId).filter(i => !have.has(i.id)));
            const haveL = new Set(s.listings.map((l) => l.id));
            s.listings.push(...extraSampleListings().filter(l => !haveL.has(l.id)));
        }
    }
    return s;
}
/** v4: extra SAMPLE clothes so every Category (Women, Men, Unisex, Girls, Boys) and every Age group (Child, Teenager, Adult) has its own pieces to look at. All flagged sample:true, so "Remove sample clothes" deletes them. */
function extraSampleItems(today, profileId) {
    const mk = (id, name, category, colour, gender, ageGroup, size, price, occasions, wears, ago, emoji) => ({ id, name, category, colour, brand: '', size, price, occasions, wears, lastWorn: ago === null ? null : (0, exports.daysAgo)(today, ago), emoji, sample: true, profileId, gender, ageGroup });
    const M = 'Men', B = 'Boys', G = 'Girls', U = 'Unisex', A = 'Adult', T = 'Teenager', C = 'Child';
    return [
        // Men, adult
        mk('x1', 'Oxford Shirt', 'top', 'white', M, A, 'M', 35, ['work', 'party', 'casual'], 9, 5, '👔'),
        mk('x2', 'Navy Chinos', 'bottom', 'navy', M, A, '32', 40, ['work', 'casual', 'holiday'], 11, 7, '👖'),
        mk('x3', 'Wool Suit Jacket', 'outerwear', 'grey', M, A, '40R', 120, ['work', 'party'], 6, 18, '🧥'),
        mk('x4', 'Leather Derby Shoes', 'shoes', 'brown', M, A, 'UK 9', 90, ['work', 'party'], 14, 8, '👞'),
        mk('x5', 'Crew Neck T-Shirt', 'top', 'white', M, A, 'L', 15, ['casual', 'holiday'], 20, 2, '👕'),
        mk('x6', 'Slim Jeans', 'bottom', 'denim', M, A, '32', 45, ['casual', 'party'], 16, 4, '👖'),
        mk('x7', 'Running Shorts', 'bottom', 'black', M, A, 'L', 18, ['gym'], 22, 3, '🩳'),
        mk('x8', 'Gym T-Shirt', 'top', 'blue', M, A, 'L', 16, ['gym'], 24, 3, '🎽'),
        mk('x9', 'Canvas Trainers', 'shoes', 'white', M, A, 'UK 9', 50, ['casual', 'gym', 'holiday'], 30, 3, '👟'),
        mk('x10', 'Leather Watch', 'accessory', 'brown', M, A, 'One size', 80, ['work', 'party'], 25, 5, '⌚'),
        // Boys, child
        mk('x11', 'Dinosaur T-Shirt', 'top', 'green', B, C, 'Age 6–7', 8, ['casual', 'holiday'], 10, 4, '👕'),
        mk('x12', 'Grey Joggers', 'bottom', 'grey', B, C, 'Age 6–7', 12, ['casual', 'gym'], 14, 3, '👖'),
        mk('x13', 'Zip Hoodie', 'outerwear', 'navy', B, C, 'Age 6–7', 18, ['casual'], 9, 6, '🧥'),
        mk('x14', 'Light-Up Trainers', 'shoes', 'black', B, C, 'UK 12', 22, ['casual', 'gym', 'holiday'], 18, 2, '👟'),
        mk('x15', 'Smart Shirt', 'top', 'blue', B, C, 'Age 6–7', 14, ['party', 'work'], 3, 40, '👔'),
        mk('x16', 'Smart Trousers', 'bottom', 'navy', B, C, 'Age 6–7', 16, ['party', 'work'], 3, 40, '👖'),
        mk('x17', 'Football Shorts', 'bottom', 'red', B, C, 'Age 6–7', 7, ['gym'], 12, 3, '🩳'),
        mk('x18', 'Sports Top', 'top', 'yellow', B, C, 'Age 6–7', 9, ['gym'], 12, 3, '🎽'),
        // Girls, child
        mk('x19', 'Floral Party Dress', 'dress', 'pink', G, C, 'Age 6–7', 20, ['party', 'holiday'], 2, 60, '👗'),
        mk('x20', 'Purple Leggings', 'bottom', 'purple', G, C, 'Age 6–7', 8, ['casual', 'gym'], 15, 3, '👖'),
        mk('x21', 'Striped T-Shirt', 'top', 'blue', G, C, 'Age 6–7', 8, ['casual', 'holiday', 'gym'], 11, 4, '👚'),
        mk('x22', 'Knit Cardigan', 'outerwear', 'cream', G, C, 'Age 6–7', 15, ['casual', 'party'], 7, 10, '🧥'),
        mk('x23', 'Ballet Flats', 'shoes', 'pink', G, C, 'UK 12', 16, ['party', 'casual'], 5, 20, '🥿'),
        mk('x24', 'Everyday Trainers', 'shoes', 'white', G, C, 'UK 12', 20, ['casual', 'gym', 'holiday'], 20, 2, '👟'),
        mk('x25', 'Yellow Sun Dress', 'dress', 'yellow', G, C, 'Age 6–7', 14, ['casual', 'holiday'], 4, 30, '👗'),
        // Boys, teenager
        mk('x26', 'Graphic Hoodie', 'outerwear', 'black', B, T, 'Age 13–14', 25, ['casual'], 18, 2, '🧥'),
        mk('x27', 'Slim Jeans', 'bottom', 'denim', B, T, 'Age 13–14', 22, ['casual', 'party'], 14, 4, '👖'),
        mk('x28', 'Plain T-Shirt', 'top', 'white', B, T, 'Age 13–14', 10, ['casual', 'holiday', 'gym'], 16, 3, '👕'),
        mk('x29', 'Basketball Trainers', 'shoes', 'white', B, T, 'UK 6', 45, ['casual', 'gym', 'holiday'], 25, 2, '👟'),
        mk('x30', 'Check Shirt', 'top', 'navy', B, T, 'Age 13–14', 18, ['party', 'work'], 4, 25, '👔'),
        mk('x31', 'Gym Shorts', 'bottom', 'black', B, T, 'Age 13–14', 12, ['gym'], 15, 3, '🩳'),
        // Girls, teenager
        mk('x32', 'Crop Top', 'top', 'pink', G, T, 'Age 13–14', 12, ['casual', 'party', 'holiday'], 9, 5, '👚'),
        mk('x33', 'High-Waist Jeans', 'bottom', 'denim', G, T, 'Age 13–14', 24, ['casual', 'party'], 13, 4, '👖'),
        mk('x34', 'Puffer Jacket', 'outerwear', 'black', G, T, 'Age 13–14', 40, ['casual'], 10, 6, '🧥'),
        mk('x35', 'Platform Trainers', 'shoes', 'white', G, T, 'UK 5', 40, ['casual', 'party', 'holiday'], 12, 4, '👟'),
        mk('x36', 'Skater Dress', 'dress', 'black', G, T, 'Age 13–14', 22, ['party'], 3, 35, '👗'),
        mk('x37', 'Sports Leggings', 'bottom', 'grey', G, T, 'Age 13–14', 15, ['gym'], 14, 3, '👖'),
        mk('x38', 'Sports Top', 'top', 'coral', G, T, 'Age 13–14', 12, ['gym'], 14, 3, '🎽'),
        // Unisex, child and teenager
        mk('x39', 'Yellow Rain Mac', 'outerwear', 'yellow', U, C, 'Age 4–5', 15, ['casual', 'holiday'], 6, 12, '🧥'),
        mk('x40', 'Wellington Boots', 'shoes', 'green', U, C, 'UK 10', 12, ['casual'], 6, 12, '🥾'),
        mk('x41', 'Varsity Hoodie', 'outerwear', 'grey', U, T, 'Age 14–15', 22, ['casual'], 8, 9, '🧥'),
        mk('x42', 'Canvas Backpack', 'accessory', 'khaki', U, T, 'One size', 20, ['casual', 'holiday'], 20, 2, '🎒'),
    ];
}
function extraSampleListings() {
    const L = (id, title, price, seller, emoji, tags, gender, ageGroup) => ({ gender, ageGroup, id, title, description: 'Sample listing from a made-up demo seller. For demonstration only.', price, hashtags: tags, seller, status: 'active', mine: false, emoji });
    return [
        L('m10', 'Waxed Jacket – Size L', 85, 'ned_vintage', '🧥', ['#mensfashion', '#jacket', '#preloved'], 'Men', 'Adult'),
        L('m11', 'Chelsea Boots – UK 9', 55, 'bootsandbrogues', '🥾', ['#mensfashion', '#boots', '#preloved'], 'Men', 'Adult'),
        L('m12', 'Girls Rainbow Jumper – Age 4–5', 8, 'mumof2', '🧶', ['#girlsfashion', '#knitwear', '#preloved'], 'Girls', 'Child'),
        L('m13', 'Boys Football Kit – Age 10–11', 14, 'tinywardrobe', '🎽', ['#boysfashion', '#football', '#preloved'], 'Boys', 'Child'),
        L('m14', 'Girls Puffer Jacket – 13–14 yrs', 30, 'teen_threads', '🧥', ['#teenstyle', '#puffer', '#preloved'], 'Girls', 'Teenager'),
        L('m15', 'Boys Slim Jeans – 13–14 yrs', 16, 'teen_threads', '👖', ['#teenstyle', '#denim', '#preloved'], 'Boys', 'Teenager'),
        L('m16', 'Kids Wellies – UK 10', 6, 'mumof2', '🥾', ['#kidsfashion', '#wellies', '#preloved'], 'Unisex', 'Child'),
    ];
}
function seedState(today) {
    const G = { i1: 'Women', i2: 'Women', i3: 'Unisex', i4: 'Unisex', i5: 'Unisex', i6: 'Women', i7: 'Women', i8: 'Unisex', i9: 'Unisex', i10: 'Unisex', i11: 'Unisex', i12: 'Unisex', i13: 'Women', i14: 'Women', i15: 'Women', i16: 'Unisex' };
    const it = (id, name, category, colour, brand, size, price, occasions, wears, ago, emoji) => ({ id, name, category, colour, brand, size, price, occasions, wears, lastWorn: ago === null ? null : (0, exports.daysAgo)(today, ago), emoji, sample: true, profileId: 'p1', gender: G[id], ageGroup: 'Adult' });
    const items = [
        it('i1', 'Tailored Blazer', 'outerwear', 'navy', 'Reiss', 'UK 10', 149, ['work', 'party'], 12, 9, '🧥'),
        it('i2', 'Silk Shirt', 'top', 'cream', 'COS', 'UK 10', 79, ['work', 'party', 'holiday'], 6, 20, '👚'),
        it('i3', 'Wide-Leg Trousers', 'bottom', 'black', 'Zara', 'UK 10', 49, ['work', 'casual', 'party'], 10, 6, '👖'),
        it('i4', 'Straight Jeans', 'bottom', 'denim', "Levi's", '28', 90, ['casual', 'holiday'], 20, 3, '👖'),
        it('i5', 'Ribbed Knit Jumper', 'top', 'beige', '& Other Stories', 'M', 65, ['casual', 'work'], 8, 14, '🧶'),
        it('i6', 'Satin Slip Dress', 'dress', 'emerald', 'Ganni', 'UK 10', 175, ['party', 'holiday'], 1, 220, '👗'),
        it('i7', 'Floral Midi Dress', 'dress', 'yellow', 'Whistles', 'UK 10', 120, ['holiday', 'party'], 0, null, '👗'),
        it('i8', 'Running Leggings', 'bottom', 'black', 'Nike', 'S', 40, ['gym'], 30, 2, '🩳'),
        it('i9', 'Sports Top', 'top', 'grey', 'Adidas', 'S', 28, ['gym'], 25, 2, '🎽'),
        it('i10', 'Trainers', 'shoes', 'white', 'Adidas', 'UK 6', 85, ['gym', 'casual'], 40, 2, '👟'),
        it('i11', 'Leather Loafers', 'shoes', 'black', 'Reiss', 'UK 6', 130, ['work', 'party'], 15, 6, '👞'),
        it('i12', 'Trench Coat', 'outerwear', 'tan', 'Barbour', 'UK 10', 220, ['casual', 'work', 'holiday'], 2, 300, '🧥'),
        it('i13', 'Gold Hoop Earrings', 'accessory', 'gold', 'Mejuri', 'One size', 45, ['work', 'party', 'holiday'], 18, 6, '💍'),
        it('i14', 'Leopard Print Skirt', 'bottom', 'brown', 'Topshop', 'UK 10', 35, ['party'], 1, 400, '👗'),
        it('i15', 'Strappy Heels', 'shoes', 'black', 'Office', 'UK 6', 70, ['party', 'holiday'], 2, 260, '👠'),
        it('i16', 'Linen Shirt', 'top', 'white', 'Mango', 'UK 10', 35, ['casual', 'holiday'], 5, 40, '👕'),
    ];
    const mk = (id, name, occasion, itemIds) => ({ id, name, occasion, itemIds, profileId: 'p1' });
    const outfits = [mk('o1', 'Boardroom Classic', 'work', ['i2', 'i3', 'i11', 'i1']), mk('o2', 'Weekend Denim', 'casual', ['i16', 'i4', 'i10', 'i12']), mk('o3', 'Gym Session', 'gym', ['i9', 'i8', 'i10'])];
    const plan = (0, exports.emptyPlan)();
    plan.Monday = { outfitId: 'o1', worn: false };
    plan.Saturday = { outfitId: 'o2', worn: false };
    const L = (id, title, price, seller, emoji, tags, gender, ageGroup) => ({ gender, ageGroup, id, title, description: 'Sample listing from a made-up demo seller. For demonstration only.', price, hashtags: tags, seller, status: 'active', mine: false, emoji });
    const listings = [
        L('m1', 'Self-Portrait Lace Dress – Size UK 8', 95, 'Amelia_W', '👗', ['#selfportrait', '#partydress', '#preloved'], 'Women', 'Adult'),
        L('m2', 'Acne Studios Wool Scarf – One Size', 60, 'closetbyjo', '🧣', ['#acnestudios', '#scarf', '#luxurypreloved'], 'Unisex', 'Adult'),
        L('m3', 'Dr. Martens 1460 Boots – UK 5', 70, 'Priya.S', '🥾', ['#drmartens', '#boots'], 'Unisex', 'Adult'),
        L('m4', 'Reformation Linen Jumpsuit – UK 12', 85, 'LondonLoops', '👗', ['#reformation', '#linen', '#summerstyle'], 'Women', 'Adult'),
        L('m5', 'Mulberry Mini Bag – Tan', 280, 'Hattie_M', '👜', ['#mulberry', '#designerbag', '#preloved'], 'Women', 'Adult'),
        L('m6', 'Ralph Lauren Cable Knit – M', 45, 'ned_vintage', '🧶', ['#ralphlauren', '#knitwear', '#vintage'], 'Men', 'Adult'),
        L('m7', 'Boys Denim Jacket – Age 8–9', 18, 'tinywardrobe', '🧥', ['#boysfashion', '#denim', '#preloved'], 'Boys', 'Child'),
        L('m8', 'Girls Floral Dress – Age 6–7', 12, 'mumof2', '👗', ['#girlsfashion', '#floral', '#preloved'], 'Girls', 'Child'),
        L('m9', 'Varsity Hoodie – Size 14–15 yrs', 22, 'teen_threads', '🧥', ['#teenstyle', '#hoodie', '#preloved'], 'Unisex', 'Teenager'),
    ];
    return { items: [...items, ...extraSampleItems(today, 'p1')], outfits, listings: [...listings, ...extraSampleListings()], profiles: [{ id: 'p1', name: 'Me', gender: 'All genders', ageGroup: 'Adult' }], activeProfile: 'p1', plans: { p1: plan }, social: [], wallet: 200, orders: [], samplesV4: true };
}
;return exports})();
