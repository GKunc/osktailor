// Small client for the Buffer API (https://developers.buffer.com): one account, one channel per network.
// Needs a Buffer API key in BUFFER_API_KEY. The *_URL variables exist only so tests can use a fake server.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const API_URL = process.env.BUFFER_API_URL || 'https://api.buffer.com';
const UPLOAD_URL = process.env.BUFFER_UPLOAD_URL || 'https://uploads.buffer.com/uploads';
const POLL_MS = Number(process.env.BUFFER_POLL_MS || 5000);
const POLL_TRIES = 36; // about 3 minutes
const PAGE_SIZE = 50;
// A post in one of these states is on the network or on its way there. "error" and "draft" are not.
const ALIVE = ['scheduled', 'sending', 'sent', 'needs_approval'];

export const hasKey = () => Boolean(process.env.BUFFER_API_KEY);
const authorization = () => ({ Authorization: `Bearer ${process.env.BUFFER_API_KEY}` });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function graphql(query, variables = {}) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authorization() },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (body.errors?.length) throw new Error(`Buffer: ${body.errors[0].message}`);
  if (!res.ok || !body.data) throw new Error(`Buffer answered HTTP ${res.status}`);
  return body.data;
}

/** Every channel connected to the account, in all its organizations. */
export async function listChannels() {
  const { account } = await graphql('query { account { organizations { id } } }');
  const lists = await Promise.all(account.organizations.map(({ id }) => graphql(
    `query ($id: OrganizationId!) {
      channels(input: { organizationId: $id }) {
        id organizationId service type name displayName isDisconnected isLocked externalLink
      }
    }`, { id })));
  return lists.flatMap((l) => l.channels);
}

/** Posts on the channel since `startDate` that are published or about to be. */
export async function listPosts(channel, startDate) {
  const input = {
    organizationId: channel.organizationId,
    filter: { channelIds: [channel.id], status: ALIVE, startDate },
  };
  const posts = [];
  let after = null;
  do {
    const { posts: page } = await graphql(
      `query ($input: PostsInput!, $first: Int, $after: String) {
        posts(input: $input, first: $first, after: $after) {
          edges { node {
            id text status externalLink
            metadata { ... on GoogleBusinessPostMetadata { details { ... on GoogleBusinessWhatsNewMetaData { link } } } }
          } }
          pageInfo { hasNextPage endCursor }
        }
      }`, { input, first: PAGE_SIZE, after });
    posts.push(...(page.edges || []).map((e) => e.node));
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return posts;
}

/** Uploads an image file to Buffer and returns its asset id. */
export async function uploadImage(organizationId, file) {
  const bytes = readFileSync(file);
  const base64 = (s) => Buffer.from(s).toString('base64');
  const res = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: {
      ...authorization(),
      'Tus-Resumable': '1.0.0',
      'Content-Type': 'application/offset+octet-stream',
      'Upload-Length': String(bytes.length),
      'Upload-Metadata': `filename ${base64(basename(file))},organizationId ${base64(organizationId)}`,
    },
    body: bytes,
  });
  const text = await res.text();
  if (res.status === 403) throw new Error('the Buffer key may not upload images: create a new key with every permission ticked');
  if (!res.ok) throw new Error(`image upload failed (HTTP ${res.status}): ${text.slice(0, 200)}`);
  return JSON.parse(text).id;
}

/** Publishes right away. Returns the new post's id. */
export async function shareNow({ channel, text, assetId, metadata }) {
  const input = {
    channelId: channel.id,
    text,
    metadata,
    assets: [{ image: { id: assetId } }],
    schedulingType: 'automatic',
    mode: 'shareNow',
  };
  const { createPost } = await graphql(
    `mutation ($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess { post { id } }
        ... on MutationError { message }
      }
    }`, { input });
  if (!createPost.post) throw new Error(createPost.message || 'Buffer did not accept the post');
  return createPost.post.id;
}

/** Waits until the network accepts or refuses the post. Returns { status, externalLink }. */
export async function waitUntilSent(id) {
  let post;
  for (let i = 0; i < POLL_TRIES; i++) {
    await sleep(POLL_MS);
    ({ post } = await graphql(
      'query ($id: PostId!) { post(input: { id: $id }) { status externalLink error { message } } }', { id }));
    if (post.status === 'error') throw new Error(post.error?.message || 'the network refused the post');
    if (post.status === 'sent') break;
  }
  return post;
}
