from django.db import models


class ObraNaLista(models.Model):
    """Obra salva na biblioteca local do AniTrack."""

    ANIME = "ANIME"
    MANGA = "MANGA"
    TIPOS = [
        (ANIME, "Anime"),
        (MANGA, "Mangá"),
    ]

    # O ID do AniList identifica cada obra. Como não há login, a biblioteca
    # é única para esta instalação do projeto.
    anilist_id = models.PositiveIntegerField(unique=True)
    titulo = models.CharField(max_length=255)
    capa = models.URLField(max_length=1000, blank=True)
    tipo = models.CharField(max_length=5, choices=TIPOS)
    generos = models.JSONField(default=list, blank=True)
    total_itens = models.PositiveIntegerField(null=True, blank=True)
    ano = models.PositiveSmallIntegerField(null=True, blank=True)
    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-atualizado_em", "titulo"]

    def __str__(self):
        return f"{self.titulo} ({self.tipo})"


class ItemConcluido(models.Model):
    """Episódio assistido ou capítulo lido de uma obra."""

    obra = models.ForeignKey(
        ObraNaLista,
        on_delete=models.CASCADE,
        related_name="itens_concluidos",
    )
    numero = models.PositiveIntegerField()
    criado_em = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["numero"]
        constraints = [
            models.UniqueConstraint(
                fields=["obra", "numero"],
                name="unq_item_concluido_por_obra",
            )
        ]

    def __str__(self):
        return f"{self.obra.titulo} - item {self.numero}"
