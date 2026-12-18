import { useCallback, useMemo, useState } from 'react';
import { BLOG_POSTS } from '../data/blogPosts';
import { useAuth } from '../hooks/useAuth';
import * as contentService from '../services/contentService';
import { getStartupData } from '../services/startup';
import { isPublished, sortPosts } from '../utils/blog';
import { ContentContext } from './ContentContext';

const unfeature = (post) => (post.featured ? { ...post, featured: false } : post);

const NO_MESSAGES = [];

export default function ContentProvider({ children }) {
  const { isAdmin } = useAuth();

  const [postList, setPostList] = useState(() => getStartupData().posts ?? BLOG_POSTS);
  const posts = useMemo(() => sortPosts(postList), [postList]);
  const publishedPosts = useMemo(() => posts.filter(isPublished), [posts]);

  const addPost = useCallback(async (details) => {
    const post = await contentService.createPost(details);
    setPostList((list) => [...(post.featured ? list.map(unfeature) : list), post]);
    return post;
  }, []);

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
      if (error.status !== 404) throw error;
    }
    setPostList((list) => list.filter((post) => post.slug !== slug));
  }, []);

  const [allMessages, setAllMessages] = useState([]);
  const messages = isAdmin ? allMessages : NO_MESSAGES;

  const loadAdminContent = useCallback(async () => {
    const [postsFromServer, messagesFromServer] = await Promise.all([contentService.fetchPosts(), contentService.fetchMessages()]);
    setPostList(postsFromServer);
    setAllMessages(messagesFromServer);
  }, []);

  const updateMessage = useCallback(async (id, changes) => {
    const saved = await contentService.updateMessage(id, changes);
    setAllMessages((prev) => prev.map((message) => (message.id === id ? saved : message)));
    return saved;
  }, []);

  const markMessagesRead = useCallback(async (ids) => {
    await contentService.markMessagesRead(ids);
    setAllMessages((prev) => prev.map((message) => (ids.includes(message.id) ? { ...message, read: true } : message)));
  }, []);

  const deleteMessage = useCallback(async (id) => {
    try {
      await contentService.deleteMessage(id);
    } catch (error) {
      if (error.status !== 404) throw error;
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