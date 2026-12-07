import ArticleCard from './components/ArticleCard'

const sample = {
  title: 'Lorem ipsum',
  description: 'Lorem ipsum dolor sit amet',
  extract:
    'Lorem ipsum dolor sit amet consectetur adipisicing elit. Iure commodi eligendi, porro ipsam id culpa! Unde blanditiis, rerum illo ducimus quidem animi id ab, dolorum, repellat voluptas libero facilis fugiat!',
  thumbnail: { source: 'https://picsum.photos/800/1200' },
  content_urls: {
    desktop: { page: '' },
  },
}

export default function App() {
  return (
    <main className="flex h-dvh items-center justify-center bg-black">
      <div className="h-full w-full overflow-hidden sm:h-[92dvh] sm:max-h-215 sm:w-auto sm:aspect-9/16 sm:rounded-2xl">
        <ArticleCard article={sample} />
      </div>
    </main>
  )
}