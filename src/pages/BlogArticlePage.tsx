import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar } from "lucide-react";
import Layout from "@/components/Layout";
import { formatDate, useActualites } from "@/hooks/useAccueil";

const BlogArticlePage = () => {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError } = useActualites();
  const article = data?.find(a => a.id === id);

  return (
    <Layout>
      <section className="py-12 bg-cream min-h-[60vh]">
        <div className="container max-w-3xl">
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-primary font-medium hover:underline mb-6">
            <ArrowLeft className="h-4 w-4" /> Toutes les actualités
          </Link>

          {article ? (
            <article className="bg-card rounded-2xl border border-border overflow-hidden">
              {article.image_url && <img src={article.image_url} alt={article.titre} className="w-full max-h-[480px] object-cover" />}
              <div className="p-6 md:p-8">
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mb-3">
                  <Calendar className="h-3.5 w-3.5" /> {formatDate(article.date_publication)}
                  {article.categorie && <span>· {article.categorie}</span>}
                  {article.auteur && <span>· Par {article.auteur}</span>}
                </p>
                <h1 className="font-display text-2xl md:text-3xl font-bold text-primary mb-5">{article.titre}</h1>
                <p className="text-foreground leading-relaxed whitespace-pre-line">{article.texte}</p>
              </div>
            </article>
          ) : (
            <p className="text-muted-foreground text-center py-12">
              {isLoading ? "Chargement…"
                : isError ? "L'actualité n'a pas pu être chargée. Réessayez dans un instant."
                : "Cette actualité n'existe pas ou a été supprimée."}
            </p>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default BlogArticlePage;
