declare module 'virtual:topics' {
  const topics: Record<string, import('./core/topics').LoadedTopic>
  export default topics
}
