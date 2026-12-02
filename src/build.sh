#!/bin/sh
set -e
cd /home/user/physgen
printf '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' > /tmp/twb/in.css
cat > /tmp/twb/tailwind.config.js <<'C'
module.exports={content:['/home/user/physgen/shell.html','/home/user/physgen/ui.js','/home/user/physgen/core.js','/home/user/physgen/drawcore.js','/home/user/physgen/sample.js','/home/user/physgen/steels.js','/home/user/physgen/drafts.js','/home/user/physgen/importer.js','/home/user/physgen/ai.js','/home/user/physgen/previewedit.js','/home/user/physgen/picker.js','/home/user/physgen/heat.js','/home/user/physgen/labui.js','/home/user/physgen/games.js','/home/user/physgen/labdata.js','/home/user/physgen/docs.js','/home/user/physgen/board.js','/home/user/physgen/roadmap.js','/home/user/physgen/practice.js','/home/user/physgen/classroom.js','/home/user/physgen/pages.js','/home/user/physgen/features.js','/home/user/physgen/diagrams.js'],theme:{extend:{}},plugins:[]}
C
/tmp/twb/node_modules/.bin/tailwindcss -c /tmp/twb/tailwind.config.js -i /tmp/twb/in.css -o /tmp/twb/out.css --minify 2>/dev/null
python3 - <<'P'
shell=open('/home/user/physgen/shell.html').read()
css=open('/tmp/twb/out.css').read()
core=open('/home/user/physgen/core.js').read()+'\n'+open('/home/user/physgen/labdata.js').read()+'\n'+open('/home/user/physgen/drawcore.js').read(); ui=open('/home/user/physgen/ui.js').read(); k=ui.rfind('storageInit().then(init);'); ui=ui[:k]+open('/home/user/physgen/importer.js').read()+'\n'+open('/home/user/physgen/ai.js').read()+'\n'+open('/home/user/physgen/previewedit.js').read()+'\n'+open('/home/user/physgen/picker.js').read()+'\n'+open('/home/user/physgen/heat.js').read()+'\n'+open('/home/user/physgen/labui.js').read()+'\n'+open('/home/user/physgen/games.js').read()+'\n'+open('/home/user/physgen/docs.js').read()+'\n'+open('/home/user/physgen/board.js').read()+'\n'+open('/home/user/physgen/roadmap.js').read()+'\n'+open('/home/user/physgen/practice.js').read()+'\n'+open('/home/user/physgen/classroom.js').read()+'\n'+open('/home/user/physgen/pages.js').read()+'\n'+open('/home/user/physgen/features.js').read()+'\n'+open('/home/user/physgen/diagrams.js').read()+'\n'+ui[k:]; sample=open('/home/user/physgen/sample.js').read()+'\n'+open('/home/user/physgen/steels.js').read()+'\n'+open('/home/user/physgen/drafts.js').read()+'\n'+open('/home/user/physgen/textbank.js').read()+'\n'+open('/home/user/physgen/textbank2.js').read()+'\n'+open('/home/user/physgen/textbank3.js').read()+'\n'+open('/home/user/physgen/textbank4.js').read()+'\n'+open('/home/user/physgen/textbank5.js').read()+'\n'+open('/home/user/physgen/walker.js').read()+''.join('\n'+open(f).read() for f in sorted(__import__('glob').glob('/home/user/physgen/morebank*.js')))+'\n'+open('/home/user/physgen/databank.js').read()
out=shell.replace('/*TAILWIND*/',css)+'<script>\n'+core+'\n'+sample+'</script>\n<script>\n'+ui+'</script>\n</body>\n</html>\n'
open('/home/user/physgen/physgen.html','w').write(out)
P
