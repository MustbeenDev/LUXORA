import { useCallback, useMemo, useState } from 'react';
import { BLOG_POSTS } from '../data/blogPosts';
import { useAuth } from '../hooks/useAuth';
import * as contentService from '../services/contentService';
import { getStartupData } from '../services/startup';
import { isPublished, sortPosts } from '../utils/blog';
import { ContentContext } from './ContentContext';

/** Only one article can be featured at the top of the Blog page. */
const unfeature = (post) => (post.featured ? { ...post, featured: false } : post);

const NO_MESSAGES = [];

export default function ContentProvider({ children }) {
  const { isAdmin } = useAuth();

  // Blog articles from the server (loaded before the site opens; admins also get their drafts).
  // If the server couldn't be reached on a first visit, the articles in src/data/blogPosts.js are shown.
  const [postList, setPostList] = useState(() => getStartupData().posts ?? BLOG_POSTS);
  const posts = useMemo(() => sortPosts(postList), [postList]);
  const publishedPosts = useMemo(() => posts.filter(isPublished), [posts]);

  /** Admin: saves a new article on the server and returns it. */
  const addPost = useCallback(async (details) => {
    const post = await contentService.createPost(details);
    setPostList((list) => [...(post.featured ? list.map(unfeature) : list), post]);
    return post;
  }, []);

  /** Admin: changes the article saved under `slug` (the changes may include a new slug). */
  const updatePost = useCallback(async (slug, changes) => {
    const saved = await contentService.updatePost(slug, changes);
    setPostList((list) =>
      list.map((post) => {
        if (post.slug === slug) return saved;
        return saved.featured ? unfeature(post) : post;
      }),
    );
    return saved;
  }, []);

  const deletePost = useCallback(async (slug) => {
    try {
      await contentService.deletePost(slug);
    } catch (error) {
      if (error.status !== 404) throw error; // 404 = already deleted (e.g. in another tab)
    }
    setPostList((list) => list.filter((post) => post.slug !== slug));
  }, []);

  // Messages sent from the Contact page (newest first) — loaded by AdminLayout when an admin opens
  // the panel, hidden again after logging out.
  const [allMessages, setAllMessages] = useState([]);
  const messages = isAdmin ? allMessages : NO_MESSAGES;

  /** Admin: loads every article (with drafts) and every message from the server. */
  const loadAdminContent = useCallback(async () => {
    const [postsFromServer, messagesFromServer] = await Promise.all([contentService.fetchPosts(), contentService.fetchMessages()]);
    setPostList(postsFromServer);
    setAllMessages(messagesFromServer);
  }, []);

  /** Admin. changes: { read } · { archived } · { replied } (true/false). */
  const updateMessage = useCallback(async (id, changes) => {
    const saved = await contentService.updateMessage(id, changes);
    setAllMessages((prev) => prev.map((message) => (message.id === id ? saved : message)));
    return saved;
  }, []);

  /** Admin: marks several messages as read at once. */
  const markMessagesRead = useCallback(async (ids) => {
    await contentService.markMessagesRead(ids);
    setAllMessages((prev) => prev.map((message) => (ids.includes(message.id) ? { ...message, read: true } : message)));
  }, []);

  const deleteMessage = useCallback(async (id) => {
    try {
      await contentService.deleteMessage(id);
    } catch (error) {
      if (error.status !== 404) throw error; // 404 = already deleted
    }
    setAllMessages((prev) => prev.filter((message) => message.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      posts,
      publishedPosts,
      addPost,
      updatePost,
      deletePost,
      messages,
      loadAdminContent,
      updateMessage,
      markMessagesRead,
      deleteMessage,
    }),
    [posts, publishedPosts, addPost, updatePost, deletePost, messages, loadAdminContent, updateMessage, markMessagesRead, deleteMessage],
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}