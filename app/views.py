from django.shortcuts import render
# Create your views here.

def main_view(request):
    return render(request, "design_base.html")

def detail(request):
    return render(request, 'detalhes.html')

def explore(request):
    return render(request, 'explorar.html')

def lista(request):
    return render(request, 'lista.html')