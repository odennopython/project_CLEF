from PIL import Image
K='hotate ashitaba kanekake rotobira kamenoko koorimado funaita maguro kujiraago kazami shokudai ishiusu kannuki ookagi sangotou kanibasami'.split()
o=Image.new('RGB',(4*384,4*200),(30,29,28))
for i,k in enumerate(K): im=Image.open(f'nana/i/{k}.webp').convert('RGBA'); o.paste(im,(i%4*384,i//4*200),im)
o.save('kansa/C2.jpg',quality=92)
