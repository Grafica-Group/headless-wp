<?php
/**
 * Seed: Tallowmere Kitchens, a FICTIONAL restaurant group. No real brand, no real person, no real address.
 * Phone numbers are in the 555-0100..0199 range reserved for fiction; e-mail uses the reserved .example domain.
 * Runs once (guarded by an option); called by wordpress/blueprint.json after WordPress is installed.
 */

if (!defined('ABSPATH')) {
    require_once '/wordpress/wp-load.php';
}
require_once ABSPATH . 'wp-admin/includes/image.php';
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/media.php';

if (get_option('tallowmere_seeded')) {
    echo "already seeded\n";
    return;
}

update_option('blogname', 'Tallowmere Kitchens');
update_option('blogdescription', 'Wood fire cooking from the Ohio River valley');
update_option('permalink_structure', '/%postname%/');
update_option('timezone_string', 'America/New_York');

$media_dir = __DIR__ . '/media';
$credits   = json_decode(file_get_contents($media_dir . '/credits.json'), true);
$credit_by = [];
foreach ($credits as $c) $credit_by[$c['slug']] = $c;

$alts = [
    'tavern'  => 'A dim dining room with dark plaster walls, set tables and light from one tall window',
    'bulbs'   => 'Bare filament bulbs hanging over a dining room with a chalkboard menu behind',
    'table'   => 'A wooden table set with water, a citrus drink and folded napkins in a busy room',
    'burger'  => 'A double cheeseburger with crinkle cut fries on a tray',
    'bowl'    => 'A grain bowl with greens, radish, avocado and soft egg on a weathered board',
    'salad'   => 'A plate of shaved vegetable salad with herbs and toasted crumbs',
    'chicken' => 'Pieces of wood roasted chicken on a cast iron platter',
    'oven'    => 'A brick oven with a live fire inside, seen across a dark kitchen',
    'carrots' => 'Roasted heirloom carrots with citrus and herbs on a white plate',
];

$attachments = [];
foreach ($alts as $slug => $alt) {
    $src = "$media_dir/$slug.jpg";
    $up  = wp_upload_bits("tallowmere-$slug.jpg", null, file_get_contents($src));
    if (!empty($up['error'])) { echo "upload failed: $slug {$up['error']}\n"; continue; }
    $id = wp_insert_attachment([
        'post_mime_type' => 'image/jpeg',
        'post_title'     => ucfirst($slug),
        'post_status'    => 'inherit',
        'post_excerpt'   => sprintf('Photo: %s, %s, via Wikimedia Commons', $credit_by[$slug]['name'] ?? 'unknown', $credit_by[$slug]['license'] ?? 'licence unknown'),
    ], $up['file']);
    // Width and height only; the front end makes its own sizes at build time, so WordPress sub-sizes are skipped.
    [$w, $h] = getimagesize($up['file']);
    wp_update_attachment_metadata($id, ['width' => $w, 'height' => $h, 'file' => _wp_relative_upload_path($up['file'])]);
    update_post_meta($id, '_wp_attachment_image_alt', $alt);
    $attachments[$slug] = $id;
}

function tm_page(string $slug, string $title, int $order, array $meta, string $content, ?int $image): int {
    $id = wp_insert_post([
        'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $title,
        'menu_order' => $order, 'post_content' => $content,
    ]);
    foreach ($meta as $k => $v) update_post_meta($id, $k, $v);
    if ($image) set_post_thumbnail($id, $image);
    return $id;
}

function p(string $text): string { return "<!-- wp:paragraph -->\n<p>$text</p>\n<!-- /wp:paragraph -->\n"; }
function h2(string $text): string { return "<!-- wp:heading -->\n<h2 class=\"wp-block-heading\">$text</h2>\n<!-- /wp:heading -->\n"; }
function ul(array $items): string {
    $li = implode('', array_map(fn ($i) => "<!-- wp:list-item --><li>$i</li><!-- /wp:list-item -->", $items));
    return "<!-- wp:list -->\n<ul class=\"wp-block-list\">$li</ul>\n<!-- /wp:list -->\n";
}

/* ------------------------------------------------------------------ the six pages */

$home = tm_page('home', 'Cooked over oak, served like Sunday supper', 0, [
    'tm_eyebrow' => 'Four kitchens on the Ohio River',
    'tm_lede'    => 'We cook over oak and hickory, buy from farms a morning\'s drive away, and set the table like you are family.',
    'tm_seo_description' => 'Tallowmere Kitchens runs four wood fire restaurants along the Ohio River valley. See the menu, find a table, plan a private dinner.',
], p('Tallowmere started in 2011 as one oven in a rented garage behind a hardware store. Today there are four dining rooms, one fire in each, and the same rule in all of them: if it can be cooked over wood, it is.'), $attachments['tavern']);
update_option('show_on_front', 'page');
update_option('page_on_front', $home);

tm_page('about', 'Our story', 1, [
    'tm_eyebrow' => 'Since 2011',
    'tm_lede'    => 'One oven, a borrowed truck and a list of farmers who answered the phone. That was the whole plan.',
    'tm_seo_description' => 'How Tallowmere Kitchens grew from one garage oven into four wood fire dining rooms along the Ohio River.',
],
    h2('A fire you can taste') .
    p('Every Tallowmere kitchen is built around a hearth. Oak gives the heat, hickory gives the smoke, and a cook stands at it from lunch until the last table leaves. There is no gas line to the grill, on purpose: the fire sets the pace and the menu follows it.') .
    h2('Close to the farm') .
    p('We buy whole animals and whole harvests from eighteen farms within ninety miles of the river. When a field has a good week, the menu changes that night. When it has a bad one, we cook what came in.') .
    h2('What we hold ourselves to') .
    ul([
        'A fair wage from the first shift, and tips shared across the kitchen and the floor.',
        'Nothing from a freezer truck. Stocks, breads and ice cream are made in house every day.',
        'A table for anyone who walks in: the bar seats are never reserved.',
    ]) .
    p('Tallowmere is a fictional restaurant group made for a web development case study. The people, places and dishes on this site do not exist.'),
$attachments['oven']);

tm_page('menu', 'Menu', 2, [
    'tm_eyebrow' => 'Shared at every location',
    'tm_lede'    => 'One menu across four kitchens, with a few dishes that only one fire cooks. Prices in US dollars.',
    'tm_seo_description' => 'The Tallowmere Kitchens menu: small plates, dishes from the hearth, greens, sweets and drinks, with dietary notes.',
], p('Tell your server about any allergy. Most dishes can be made without gluten or dairy, and the kitchen will say plainly when one cannot.'), $attachments['salad']);

tm_page('locations', 'Locations', 3, [
    'tm_eyebrow' => 'Four rooms, one fire each',
    'tm_lede'    => 'From the Cincinnati riverfront to the hills above Huntington, every Tallowmere is a short walk from the water.',
    'tm_seo_description' => 'Find a Tallowmere Kitchens near you: addresses, opening hours and directions for all four restaurants.',
], p('Walk ins are welcome at every bar. For six or more, call the room directly.'), null);

tm_page('private-events', 'Private events', 4, [
    'tm_eyebrow' => 'Rehearsal dinners, wakes, birthdays, board meetings',
    'tm_lede'    => 'Every location has a room with its own door and its own table. Bring twelve people or sixty.',
    'tm_seo_description' => 'Book a private dining room at Tallowmere Kitchens for twelve to sixty guests, with family style wood fire menus.',
],
    h2('How it works') .
    ul([
        'Tell us the date, the number of guests and the location you prefer.',
        'Our events lead sends two family style menus within a day.',
        'A deposit holds the room; the rest is settled on the night.',
    ]) .
    h2('What every room has') .
    p('A dedicated server, a screen and a microphone if you want them, and a menu printed with your name at the top. Rooms seat from twelve to sixty depending on the location.'),
$attachments['table']);

tm_page('contact', 'Contact', 5, [
    'tm_eyebrow' => 'We read every message',
    'tm_lede'    => 'Questions about a booking, a dish or a job in one of our kitchens. A person answers within one working day.',
    'tm_seo_description' => 'Contact Tallowmere Kitchens about reservations, private events, press or careers.',
], p('For a table tonight, calling the location is fastest. For anything else, write to us below.'), $attachments['bulbs']);

/* ------------------------------------------------------------------ locations */

$hours_std = wp_json_encode([
    ['days' => ['Mo', 'Tu', 'We', 'Th'], 'opens' => '16:00', 'closes' => '22:00'],
    ['days' => ['Fr', 'Sa'], 'opens' => '12:00', 'closes' => '23:00'],
    ['days' => ['Su'], 'opens' => '11:00', 'closes' => '21:00'],
]);
$hours_short = wp_json_encode([
    ['days' => ['We', 'Th'], 'opens' => '17:00', 'closes' => '22:00'],
    ['days' => ['Fr', 'Sa'], 'opens' => '12:00', 'closes' => '22:30'],
    ['days' => ['Su'], 'opens' => '11:00', 'closes' => '20:00'],
]);

$locations = [
    ['cincinnati', 'Tallowmere Cincinnati', 0, 'Riverfront', '41 Tallow Landing', 'Cincinnati', 'OH', '45202', '(513) 555-0141', 39.0968, -84.5089, 40, $hours_std, 'bulbs',
        'The first dining room we opened after the garage. Forty seats around an open hearth, a long bar facing the river and the original oven, still lit every night.'],
    ['louisville', 'Tallowmere Louisville', 1, 'Butchertown', '908 Smokehouse Row', 'Louisville', 'KY', '40206', '(502) 555-0162', 38.2601, -85.7357, 60, $hours_std, 'table',
        'Our largest room, in a former meat packing hall. The smoker here runs eighteen hours a day, and the brisket on Sundays sells out before seven.'],
    ['madison', 'Tallowmere Madison', 2, 'Main Street', '12 Ferryboat Lane', 'Madison', 'IN', '47250', '(812) 555-0127', 38.7357, -85.3797, 12, $hours_short, 'oven',
        'A twelve table room in a river town of brick and iron balconies. The bread for all four kitchens is baked here first thing every morning.'],
    ['huntington', 'Tallowmere Huntington', 3, 'Old Central City', '300 Lantern Avenue', 'Huntington', 'WV', '25702', '(304) 555-0188', 38.4204, -82.4552, 24, $hours_short, 'tavern',
        'The newest Tallowmere, in an 1890s tavern with its plaster walls kept as we found them. Expect game, mountain trout and a long list of local ciders.'],
];

$location_ids = [];
foreach ($locations as [$slug, $title, $order, $hood, $street, $city, $region, $zip, $phone, $lat, $lng, $seats, $hours, $img, $body]) {
    $id = wp_insert_post([
        'post_type' => 'location', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $title,
        'menu_order' => $order, 'post_content' => p($body), 'post_excerpt' => $body,
    ]);
    $meta = [
        'tm_neighborhood' => $hood, 'tm_street' => $street, 'tm_city' => $city, 'tm_region' => $region,
        'tm_postal_code' => $zip, 'tm_phone' => $phone, 'tm_email' => "$slug@tallowmere.example",
        'tm_hours_json' => $hours, 'tm_cuisine' => 'American, wood fired', 'tm_price_range' => '$$',
        'tm_lat' => $lat, 'tm_lng' => $lng, 'tm_seats_private' => $seats,
        'tm_seo_description' => "Tallowmere $city: wood fire cooking in $hood. Hours, address, private dining for up to $seats guests.",
    ];
    foreach ($meta as $k => $v) update_post_meta($id, $k, $v);
    set_post_thumbnail($id, $attachments[$img]);
    $location_ids[$slug] = $id;
}

/* ------------------------------------------------------------------ menu */

$sections = [
    'small-plates' => ['Small plates', 1],
    'hearth'       => ['From the hearth', 2],
    'greens'       => ['Greens and grains', 3],
    'sweets'       => ['Sweets', 4],
    'drinks'       => ['To drink', 5],
];
$section_ids = [];
foreach ($sections as $slug => [$name, $order]) {
    $t = wp_insert_term($name, 'menu_section', ['slug' => $slug]);
    update_term_meta($t['term_id'], 'tm_order', $order);
    $section_ids[$slug] = $t['term_id'];
}

// [slug, title, section, price, dietary, featured, image, locations, description]
$items = [
    ['ember-bread', 'Ember bread and cultured butter', 'small-plates', 7, 'vegetarian', false, null, '', 'A Madison loaf torn warm from the oven, with butter we culture for three days and flaky river salt.'],
    ['smoked-trout-dip', 'Smoked trout dip', 'small-plates', 13, 'gluten-free', false, null, '', 'Hickory smoked trout whipped with crème fraîche and dill, served with pickled shallot and seeded crackers.'],
    ['charred-carrots', 'Charred heirloom carrots', 'small-plates', 12, 'vegetarian, gluten-free', true, 'carrots', '', 'Carrots roasted in the coals until sweet, with blood orange, toasted hazelnut and carrot top salsa verde.'],
    ['pimento-fritters', 'Pimento cheese fritters', 'small-plates', 11, 'vegetarian', false, null, '', 'Sharp cheddar and roasted pepper, fried crisp, with a pepper jelly made from last summer\'s crop.'],
    ['hearth-chicken', 'Half chicken over oak', 'hearth', 26, 'gluten-free', true, 'chicken', '', 'Brined for a day, roasted on cast iron over oak, finished with schmaltz potatoes and charred lemon.'],
    ['double-smash', 'The double smash', 'hearth', 19, '', true, 'burger', '', 'Two griddled patties of farm beef, aged cheddar, house pickles and onion on a potato bun, with crinkle fries.'],
    ['sunday-brisket', 'Sunday brisket', 'hearth', 31, 'gluten-free', false, null, 'louisville', 'Eighteen hours in the Louisville smoker. Served with burnt end beans and white bread, Sundays only, until it is gone.'],
    ['mountain-trout', 'Mountain trout on the plank', 'hearth', 28, 'gluten-free', false, null, 'huntington', 'Whole West Virginia trout roasted on a cedar plank with brown butter, ramps in season and grilled bread.'],
    ['hearth-mushrooms', 'Hen of the woods', 'hearth', 22, 'vegan, gluten-free', false, null, '', 'Whole clusters seared on the plancha, with smoked onion soubise and charred spring onions.'],
    ['farm-bowl', 'Farm bowl', 'greens', 17, 'vegetarian', true, 'bowl', '', 'Warm farro, little gem, shaved radish, avocado and a soft egg, dressed with sorghum vinaigrette.'],
    ['shaved-salad', 'Shaved vegetable salad', 'greens', 14, 'vegan, gluten-free', false, null, '', 'Whatever came in that morning, shaved thin, with herbs, lemon and toasted seeds.'],
    ['skillet-cornbread', 'Skillet cornbread', 'greens', 9, 'vegetarian', false, null, '', 'Stone ground cornmeal baked in a cast iron pan, with honey butter.'],
    ['sorghum-pie', 'Sorghum pie', 'sweets', 10, 'vegetarian', false, null, '', 'A chess pie sweetened with Kentucky sorghum, with whipped buttermilk cream.'],
    ['fire-sundae', 'Fire roasted peach sundae', 'sweets', 11, 'vegetarian, gluten-free', false, null, '', 'Peaches blistered in the oven over vanilla custard ice cream and bourbon caramel.'],
    ['river-sour', 'River sour', 'drinks', 13, 'vegan', false, null, '', 'Kentucky bourbon, lemon, smoked maple and egg white free foam.'],
    ['cider-flight', 'Local cider flight', 'drinks', 15, 'vegan, gluten-free', false, null, 'huntington', 'Four pours from orchards within an hour of Huntington.'],
];
$order = 0;
foreach ($items as [$slug, $title, $section, $price, $dietary, $featured, $img, $locs, $desc]) {
    $id = wp_insert_post([
        'post_type' => 'menu_item', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $title,
        'menu_order' => $order++, 'post_content' => p($desc), 'post_excerpt' => $desc,
    ]);
    wp_set_object_terms($id, [$section_ids[$section]], 'menu_section');
    update_post_meta($id, 'tm_price', $price);
    update_post_meta($id, 'tm_dietary', $dietary);
    update_post_meta($id, 'tm_featured', $featured);
    update_post_meta($id, 'tm_locations', $locs);
    if ($img) set_post_thumbnail($id, $attachments[$img]);
}

// The default sample content is not part of the client's site.
foreach (get_posts(['post_type' => ['post', 'page'], 'post_status' => 'any', 'numberposts' => -1]) as $p) {
    if (in_array($p->post_name, ['hello-world', 'sample-page', 'privacy-policy'], true)) wp_delete_post($p->ID, true);
}

update_option('tallowmere_seeded', gmdate('c'));
echo "seeded\n";
