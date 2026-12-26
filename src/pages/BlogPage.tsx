import Layout from "@/components/Layout";
import { Link } from "react-router-dom";
import { Calendar, Tag } from "lucide-react";
import heroImage from "@/assets/hero-church.jpg";
import { formatDate, useActualites } from "@/hooks/useAccueil";

const CATEGORIE_COULEURS: Record<string, string> = {
  "Vie Synodale": "bg-purple-100 text-purple-700",
  Jeunesse: "bg-yellow-100 text-yellow-700",
  Mission: "bg-green-100 text-green-700",
  Formation: "bg-blue-100 text-blue-700",
  Diaspora: "bg-teal-100 text-teal-700",
  Santé: "bg-red-100 text-red-700",
};

// Les articles se modifient dans /admin/accueil, onglet « Actualités »
const BlogPage = () => {
  const { data: articles, isLoading, isError } = useActualites();

  return (
    <Layout>
      {/* En-tête */}
      <div className="bg-primary py-12">
        <div className="container">
          <h1 className="font-display text-3xl md:text-4xl text-primary-foreground">
            Blog EEC
          </h1>
          <p className="mt-2 text-primary-foreground/80 text-base">
            Actualités, témoignages et vie de l'Église Évangélique du Congo
          </p>
        </div>
      </div>

      {/* Grille d'articles */}
      <section className="py-12 bg-cream">
        <div className="container">
          {!articles?.length && (
            <p className="text-center text-muted-foreground py-12">
              {isLoading ? "Chargement…"
                : isError ? "Les actualités n'ont pas pu être chargées. Réessayez dans un instant."
                : "Aucune actualité pour le moment."}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {articles?.map((article) => (
              <article
                key={article.id}
                className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden flex flex-col hover:shadow-md transition-shadow"
              >
                {/* Image */}
                <div className="h-52 bg-muted overflow-hidden">
                  <img
                    src={article.image_url || heroImage}
                    alt={article.titre}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.src = heroImage; }}
                  />
                </div>

                {/* Contenu */}
                <div className="flex flex-col flex-1 p-5">
                  {/* Catégorie & date */}
                  <div className="flex items-center gap-3 mb-3 flex-wrap">
                    {article.categorie && (
                      <span
                        className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                          CATEGORIE_COULEURS[article.categorie] ??
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <Tag className="h-3 w-3" />
                        {article.categorie}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {formatDate(article.date_publication)}
                    </span>
                  </div>

                  {/* Titre */}
                  <h2 className="font-display text-base font-bold text-foreground mb-2 leading-snug">
                    {article.titre}
                  </h2>

                  {/* Extrait */}
                  <div className="flex-1 mb-4">
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-5">
                      {article.texte}
                    </p>
                  </div>

                  {/* Auteur & lien */}
                  <div className="flex items-center justify-between pt-3 border-t border-border">
                    <span className="text-xs text-muted-foreground">
                      {article.auteur && <>Par <span className="font-medium">{article.auteur}</span></>}
                    </span>
                    <Link
                      to={`/blog/${article.id}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Lire la suite →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default BlogPage;
