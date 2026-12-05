import { jokes } from "@/data/jokes";

export function UseJokes() {
  const getRandomJoke = () => jokes[Math.floor(Math.random() * jokes.length)];

  const randomJoke = getRandomJoke(); // one time call, on page render

  return { randomJoke };
}
