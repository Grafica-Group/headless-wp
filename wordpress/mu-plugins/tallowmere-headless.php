<?php
/**
 * Plugin Name: Tallowmere Headless
 * Description: Content model, REST shape, editor previews and the on-demand revalidation webhook for the
 *              Tallowmere Kitchens headless front end (Next.js). Fictional client; portfolio reference build.
 *
 * Configuration (PHP constants; Playground passes them with --define, a real host puts them in wp-config.php):
 *   TALLOWMERE_FRONTEND_URL       e.g. http://127.0.0.1:3000  (no trailing slash)
 *   TALLOWMERE_REVALIDATE_SECRET  shared with the front end; signs the webhook body (HMAC-SHA256)
 *   TALLOWMERE_PREVIEW_SECRET     shared with the front end; guards draft reads and signs preview links
 * Without the constants, the content model still works and the webhook and previews switch themselves off.
 */

defined('ABSPATH') || exit;

const TALLOWMERE_TYPES = ['page', 'location', 'menu_item'];

/* ---------------------------------------------------------------- content model */

add_action('init', function () {
    register_post_type('location', [
        'label'         => 'Locations',
        'labels'        => ['singular_name' => 'Location', 'add_new_item' => 'Add location'],
        'public'        => true,
        'show_in_rest'  => true,
        'rest_base'     => 'locations',
        'menu_icon'     => 'dashicons-location',
        'supports'      => ['title', 'editor', 'excerpt', 'thumbnail', 'custom-fields', 'revisions', 'page-attributes'],
        'has_archive'   => false,
        'rewrite'       => ['slug' => 'locations'],
    ]);

    register_post_type('menu_item', [
        'label'         => 'Menu items',
        'labels'        => ['singular_name' => 'Menu item', 'add_new_item' => 'Add menu item'],
        'public'        => true,
        'show_in_rest'  => true,
        'rest_base'     => 'dishes',
        'menu_icon'     => 'dashicons-food',
        'supports'      => ['title', 'editor', 'excerpt', 'thumbnail', 'custom-fields', 'revisions', 'page-attributes'],
        'has_archive'   => false,
    ]);

    register_taxonomy('menu_section', ['menu_item'], [
        'label'        => 'Menu sections',
        'hierarchical' => true,
        'show_in_rest' => true,
        'rest_base'    => 'menu-sections',
    ]);

    $string = ['type' => 'string', 'single' => true, 'show_in_rest' => true, 'default' => ''];
    $bool   = ['type' => 'boolean', 'single' => true, 'show_in_rest' => true, 'default' => false];
    $number = ['type' => 'number', 'single' => true, 'show_in_rest' => true, 'default' => 0];
    $int    = ['type' => 'integer', 'single' => true, 'show_in_rest' => true, 'default' => 0];

    // Pages: the hero's three lines and its picture. The body is the block editor's content.
    foreach (['tm_eyebrow', 'tm_lede', 'tm_seo_description'] as $key) {
        register_post_meta('page', $key, $string);
    }

    // Locations.
    foreach (['tm_neighborhood', 'tm_street', 'tm_city', 'tm_region', 'tm_postal_code', 'tm_phone',
              'tm_email', 'tm_hours_json', 'tm_cuisine', 'tm_price_range', 'tm_seo_description'] as $key) {
        register_post_meta('location', $key, $string);
    }
    register_post_meta('location', 'tm_lat', $number);
    register_post_meta('location', 'tm_lng', $number);
    register_post_meta('location', 'tm_seats_private', $int);

    // Menu items.
    register_post_meta('menu_item', 'tm_price', $number);
    register_post_meta('menu_item', 'tm_dietary', $string); // comma list: vegetarian, vegan, gluten-free
    register_post_meta('menu_item', 'tm_featured', $bool);
    register_post_meta('menu_item', 'tm_locations', $string); // comma list of location slugs; empty = all
});

/* The featured image's alt text and size, in the post's own REST response (saves one request per card). */
add_action('rest_api_init', function () {
    register_rest_field(TALLOWMERE_TYPES, 'tm_image', [
        'get_callback' => fn ($post) => tallowmere_image((int) ($post['featured_media'] ?? 0)),
        'schema'       => ['type' => ['object', 'null']],
    ]);
    register_rest_field(['menu_item'], 'tm_section', [
        'get_callback' => function ($post) {
            $terms = get_the_terms($post['id'], 'menu_section');
            if (!$terms || is_wp_error($terms)) return null;
            $t = $terms[0];
            return ['slug' => $t->slug, 'name' => $t->name, 'order' => (int) get_term_meta($t->term_id, 'tm_order', true)];
        },
        'schema' => ['type' => ['object', 'null']],
    ]);

    register_rest_route('tallowmere/v1', '/preview/(?P<id>\d+)', [
        'methods'             => 'GET',
        'permission_callback' => 'tallowmere_preview_permission',
        'callback'            => 'tallowmere_preview_payload',
    ]);
});

function tallowmere_image(int $id): ?array {
    if (!$id) return null;
    $src = wp_get_attachment_image_src($id, 'full');
    if (!$src) return null;
    return [
        'id'     => $id,
        'url'    => $src[0],
        'width'  => (int) $src[1],
        'height' => (int) $src[2],
        'alt'    => (string) get_post_meta($id, '_wp_attachment_image_alt', true),
        'file'   => basename((string) get_attached_file($id)),
    ];
}

/* ---------------------------------------------------------------- editor previews */

function tallowmere_preview_token(int $id): string {
    return hash_hmac('sha256', 'preview:' . $id, (string) TALLOWMERE_PREVIEW_SECRET);
}

/* The editor's Preview button opens the front end, which checks the token and turns on Next's draft mode. */
add_filter('preview_post_link', function ($link, $post) {
    if (!defined('TALLOWMERE_FRONTEND_URL') || !defined('TALLOWMERE_PREVIEW_SECRET')) return $link;
    if (!in_array($post->post_type, TALLOWMERE_TYPES, true)) return $link;
    return add_query_arg([
        'id'    => $post->ID,
        'type'  => $post->post_type,
        'token' => tallowmere_preview_token((int) $post->ID),
    ], TALLOWMERE_FRONTEND_URL . '/api/preview');
}, 10, 2);

/* The front end reads a draft server to server, with the shared secret in a header; never from the browser. */
function tallowmere_preview_permission(WP_REST_Request $req): bool {
    if (!defined('TALLOWMERE_PREVIEW_SECRET') || TALLOWMERE_PREVIEW_SECRET === '') return false;
    $given = (string) $req->get_header('x-tallowmere-preview');
    return $given !== '' && hash_equals((string) TALLOWMERE_PREVIEW_SECRET, $given);
}

function tallowmere_preview_payload(WP_REST_Request $req) {
    $post = get_post((int) $req['id']);
    if (!$post || !in_array($post->post_type, TALLOWMERE_TYPES, true)) {
        return new WP_Error('not_found', 'No such post', ['status' => 404]);
    }
    // The newest unsaved edit wins: an autosave newer than the post is what the editor is looking at.
    $source   = $post;
    $autosave = wp_get_post_autosave($post->ID);
    if ($autosave && strtotime($autosave->post_modified_gmt) >= strtotime($post->post_modified_gmt)) {
        $source = $autosave;
    }
    $meta = [];
    foreach (get_registered_meta_keys('post', $post->post_type) as $key => $_) {
        $meta[$key] = get_post_meta($post->ID, $key, true);
    }
    return [
        'id'       => $post->ID,
        'type'     => $post->post_type,
        'status'   => $post->post_status,
        'slug'     => $post->post_name ?: 'draft-' . $post->ID,
        'title'    => ['rendered' => get_the_title($source)],
        'content'  => ['rendered' => apply_filters('the_content', $source->post_content)],
        'excerpt'  => ['rendered' => $source->post_excerpt],
        'modified' => $source->post_modified_gmt,
        'meta'     => $meta,
        'tm_image' => tallowmere_image((int) get_post_thumbnail_id($post->ID)),
    ];
}

/* ---------------------------------------------------------------- revalidation webhook */

/**
 * Tags the front end must expire when a post changes. Kept in step with lib/content/tags.ts.
 * A menu item or location also appears on the home page, so 'home' goes with them.
 */
function tallowmere_tags_for(WP_Post $post): array {
    switch ($post->post_type) {
        case 'page':      return ['wp', 'pages', 'page:' . $post->post_name, 'search'];
        case 'location':  return ['wp', 'locations', 'location:' . $post->post_name, 'home', 'search'];
        case 'menu_item': return ['wp', 'menu', 'home', 'search'];
    }
    return [];
}

function tallowmere_send_revalidate(WP_Post $post, string $event): void {
    if (!defined('TALLOWMERE_FRONTEND_URL') || !defined('TALLOWMERE_REVALIDATE_SECRET')) return;
    // Paused by an administrator, e.g. during a bulk import; the front end catches up on the next publish or
    // within the ISR window. Also how the e2e suite proves that freshness comes from the webhook.
    if (get_option('tallowmere_webhook_paused')) return;
    $tags = tallowmere_tags_for($post);
    if (!$tags) return;
    $body = wp_json_encode([
        'event' => $event,
        'type'  => $post->post_type,
        'id'    => $post->ID,
        'slug'  => $post->post_name,
        'tags'  => $tags,
        'sent'  => time(),
    ]);
    $sig = hash_hmac('sha256', $body, (string) TALLOWMERE_REVALIDATE_SECRET);
    $res = wp_remote_post(TALLOWMERE_FRONTEND_URL . '/api/revalidate', [
        'headers' => ['content-type' => 'application/json', 'x-tallowmere-signature' => 'sha256=' . $sig],
        'body'    => $body,
        'timeout' => 5,
    ]);
    // Keep the last delivery visible to editors and to the e2e suite (Tools > Site Health would be the real home).
    update_option('tallowmere_last_webhook', [
        'at'     => gmdate('c'),
        'post'   => $post->ID,
        'event'  => $event,
        'status' => is_wp_error($res) ? $res->get_error_message() : wp_remote_retrieve_response_code($res),
    ], false);
}

add_action('transition_post_status', function ($new, $old, $post) {
    if (wp_is_post_revision($post) || wp_is_post_autosave($post)) return;
    if (!in_array($post->post_type, TALLOWMERE_TYPES, true)) return;
    if ($new === 'publish' || $old === 'publish') {
        // Runs at shutdown, after the REST controller has also saved the meta, so the front end reads the new
        // content and not the old; once per post per request, however many transitions the save fired.
        static $queued = [];
        if (isset($queued[$post->ID])) return;
        $queued[$post->ID] = true;
        $event = $new === 'publish' ? 'publish' : 'unpublish';
        $id    = $post->ID;
        add_action('shutdown', fn () => tallowmere_send_revalidate(get_post($id) ?: $post, $event));
    }
}, 10, 3);

/* A menu section renamed, reordered, added or removed changes the menu page: send the menu's tags. */
function tallowmere_send_tags(array $tags, string $event, string $what): void {
    if (!defined('TALLOWMERE_FRONTEND_URL') || !defined('TALLOWMERE_REVALIDATE_SECRET')) return;
    if (get_option('tallowmere_webhook_paused')) return;
    $body = wp_json_encode(['event' => $event, 'type' => $what, 'tags' => $tags, 'sent' => time()]);
    $res  = wp_remote_post(TALLOWMERE_FRONTEND_URL . '/api/revalidate', [
        'headers' => ['content-type' => 'application/json', 'x-tallowmere-signature' => 'sha256=' . hash_hmac('sha256', $body, (string) TALLOWMERE_REVALIDATE_SECRET)],
        'body'    => $body,
        'timeout' => 5,
    ]);
    update_option('tallowmere_last_webhook', ['at' => gmdate('c'), 'post' => 0, 'event' => $event, 'status' => is_wp_error($res) ? $res->get_error_message() : wp_remote_retrieve_response_code($res)], false);
}
foreach (['created_menu_section', 'edited_menu_section', 'delete_menu_section'] as $hook) {
    add_action($hook, fn () => tallowmere_send_tags(['wp', 'menu', 'home', 'search'], $hook, 'menu_section'));
}

add_action('init', function () {
    register_setting('general', 'tallowmere_webhook_paused', [
        'type' => 'boolean', 'default' => false, 'show_in_rest' => true,
        'description' => 'Pause the revalidation webhook to the front end.',
    ]);
});

add_action('rest_api_init', function () {
    register_rest_route('tallowmere/v1', '/last-webhook', [
        'methods'             => 'GET',
        'permission_callback' => fn () => current_user_can('edit_posts'),
        'callback'            => fn () => get_option('tallowmere_last_webhook', null),
    ]);
});

/* ---------------------------------------------------------------- headless hygiene */

/* The WordPress front end is not the site: send visitors to the Next.js front end, keep wp-admin and REST. */
add_action('template_redirect', function () {
    if (!defined('TALLOWMERE_FRONTEND_URL') || is_admin() || wp_doing_ajax()) return;
    if (defined('REST_REQUEST') || isset($_GET['rest_route'])) return;
    if (is_preview()) return;
    wp_redirect(TALLOWMERE_FRONTEND_URL . '/', 302);
    exit;
});

/* The CMS itself is never indexed. */
add_filter('wp_robots', fn ($robots) => array_merge($robots, ['noindex' => true, 'nofollow' => true]));
