import re
s=open('wk7.py').read()
i=s.index("GLib.timeout_add(500,smp)"); s=s[:i]+"GLib.timeout_add(500,smp);GLib.timeout_add(7000,lambda:(L('Z',rss(),w.get_title()),Gtk.main_quit(),False)[-1]);Gtk.main();os._exit(0)\n"
open('wkcv.py','w').write(s)
