from django.shortcuts import render
from django.views.decorators.csrf import ensure_csrf_cookie


def main_view(request):
    return render(request, "design_base.html")


@ensure_csrf_cookie
def detail(request):
    # Gera o cookie CSRF usado pelo JavaScript nos POSTs/PUTs da API Django.
    return render(request, "detalhes.html")


def explore(request):
    return render(request, "explorar.html")


def lista(request):
    return render(request, "lista.html")
