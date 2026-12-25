import ids from './quizFlags.json'

/** The flag to show while the question is open: without the lettering on the few that spell out their own name. */
export const quizFlag = (id: string, flag: string) => (ids.includes(id) ? flag.replace('/flags/', '/flags/quiz/') : flag)
