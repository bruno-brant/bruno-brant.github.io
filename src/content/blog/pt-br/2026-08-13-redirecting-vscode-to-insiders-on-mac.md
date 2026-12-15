---
title: "Redirecionando vscode:// no macOS"
date: 2026-07-20 00:00:00
categories: [Customization]
tags: [software, tools, macOS]
excerpt_separator: <!--more-->
---
Eu uso a [versão Insiders do vscode](https://code.visualstudio.com/insiders) há muitos, muitos anos - embora ela quebre de vez em quando, gosto da maioria dos recursos novos que chegam bem antes do que na versão estável, e preciso admitir que, a essa altura, adoro o ícone verde no lugar do azul, mais sério.

Na Uber, com macOS, temos várias ferramentas que abrem o vscode diretamente pela sua URL (`vscode://`). Infelizmente, a Microsoft projetou o Insiders para se comportar como um aplicativo separado, então tudo - as pastas que ele usa, o protocolo, o atalho de CLI, tudo - é diferente: ele não é um substituto direto do vscode estável. No caso da URL, é `vscode-insiders://`; para a CLI, é `code-insiders`.

Recentemente, tenho usado uma ferramenta que permite inspecionar vários worktrees nos quais agentes estão trabalhando, e essa ferramenta abre o vscode usando a URL (na verdade, é uma URL SSH, o que torna um pouco pior ter que navegar manualmente). Isso me levou ao ponto de precisar de uma solução permanente para o problema (antes, eu usava scripts que, no caso da CLI, adicionavam o sufixo insiders ao protocolo da URL). Então decidi simplesmente re-registrar o protocolo, algo relativamente simples de fazer no Windows - [uma alteração no registro](https://stackoverflow.com/questions/80650/how-do-i-register-a-custom-url-protocol-in-windows).

Infelizmente, no mundo da Apple isso é um pouco mais complicado. O protocolo faz parte do manifesto do aplicativo, e alterá-lo diretamente invalida a assinatura do app, o que causaria muitos problemas. Além disso, isso traria problemas na hora de atualizar o app, e o Insiders atualiza uma ou duas vezes por dia!

Estou escrevendo isto para documentar como fiz - claro, foi só uma consulta simples ao Claude, mas ainda assim gosto de deixar registrado para referência futura:

<!--more-->

## Crie um app intermediário (shim)

Em vez de alterar o bundle do vscode, vamos criar um shim que redireciona para a versão insiders correta.

Para isso, usamos AppleScript - território completamente novo para mim, mas imagino que não seja muito diferente de vbscript:

```applescript
on open location this_URL
    do shell script "open " & quoted form of ("vscode-insiders://" & (text 10 thru -1 of this_URL))
end open location
```

_Linguagem sofisticada. `quoted form of` me faz sentir como se estivesse escrevendo COBOL de novo... `text 10 thru -1 of`, nossa, parece inglês, não?_

Você pode usar o Script Editor. Ao salvar, escolha o formato de arquivo "Application" e coloque na pasta Applications. O Claude sugeriu o nome `VSCode URL Router.app`, que eu gostei.

## 2 Registre o esquema

Esta seção já é bem "mac-zística" para mim. O PlistBuddy nos ajuda a editar arquivos Plist, que, segundo o Google, guardam as configurações de um aplicativo. Pelo comando abaixo, dá para ver que estamos editando um arquivo chamado Info.plist dentro da pasta do aplicativo / Contents. Definimos um identificador - provavelmente porque o app não tinha nenhum depois de ser salvo pelo Script Editor; usamos `local.vscode-url-router`, um nome que você deve personalizar se chamou seu app de outra coisa. Depois definimos uma propriedade chamada `CFBundleURLTypes` como um array de dicts, e definimos o primeiro item como `vscode` que, imagino, é o esquema da URL que estamos registrando:

```bash
  SHIM="/Applications/VSCode URL Router.app"
  /usr/libexec/PlistBuddy \
    -c 'Set :CFBundleIdentifier local.vscode-url-router' \
    -c 'Add :CFBundleURLTypes array' \
    -c 'Add :CFBundleURLTypes:0 dict' \
    -c 'Add :CFBundleURLTypes:0:CFBundleURLName string vscode' \
    -c 'Add :CFBundleURLTypes:0:CFBundleURLSchemes array' \
    -c 'Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string vscode' \
    "$SHIM/Contents/Info.plist"
```

Dando uma espiada no arquivo plist, vejo que é um XML simples:

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLName</key>
    <string>vscode</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>vscode</string>
    </array>
  </dict>
</array>
```

Não sei por que não editaríamos esse arquivo manualmente depois de criado, mas não vou trair as instruções do Claude aqui. Se ele diz para usar o PlistBuddy, é isso que eu vou fazer.

## 3 Assine o app

Criamos um app novo, então precisamos assiná-lo.

```sh
codesign --force --sign - "$SHIM"

```

O trecho é bem direto - basta usar o `codesign` para assinar.

## 4 Registre o app

Este último passo é um pouco misterioso - já configuramos o app para abrir o protocolo, claro, mas o sistema operacional ainda não sabe disso. Acabamos de montar a estrutura do app. Usamos a ferramenta `lsregister` para registrá-lo, que, presumo, vai ler o arquivo plist para entender o que o app faz.

```sh
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$SHIM"
```

## Conclusão

Estou ansioso para aprender o que mais posso fazer com AppleScript e todas as outras ferramentas que vêm embutidas no sistema operacional. Enquanto isso, isso vai me poupar de escrever muitos scripts e de brigar com as ferramentas internas que temos aqui.
