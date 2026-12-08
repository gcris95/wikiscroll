const formatViews = (n) =>
  new Intl.NumberFormat('it', { notation: 'compact' }).format(n)

export default function ArticleCard({ article }) {
  const { title, description, extract, thumbnail, content_urls, views, rank } = article
  const image = thumbnail?.source
  const url = content_urls?.desktop?.page

  return (
    <section className="relative h-full w-full overflow-hidden bg-neutral-900 text-white">
      {image ? (
        <img
          src={image}
          alt={title}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-linear-to-br from-indigo-700 via-purple-800 to-neutral-900" />
      )}

      <div className="absolute inset-0 bg-linear-to-t from-black via-black/60 to-black/10" />

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 pb-10 pr-20 md:pr-5">
        {views && (
          <span className="w-fit rounded-full bg-orange-500 px-3 py-1 text-xs font-bold">
            #{rank} · {formatViews(views)} visualizzazioni
          </span>
        )}
        {description && (
          <span className="w-fit rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur">
            {description}
          </span>
        )}

        <h2 className="text-3xl font-bold leading-tight">{title}</h2>

        <p className="line-clamp-6 text-sm leading-relaxed text-white/90">
          {extract}
        </p>

        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 w-fit rounded-full bg-white px-5 py-2 text-sm font-semibold text-black active:scale-95"
          >
            Read more
          </a>
        )}
      </div>
    </section>
  )
}