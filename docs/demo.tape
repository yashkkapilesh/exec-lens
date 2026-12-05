# VHS script for a terminal demo. Install vhs (https://github.com/charmbracelet/vhs) and run:
#   vhs docs/demo.tape
Output docs/demo.gif
Set Shell "bash"
Set FontSize 15
Set Width 1200
Set Height 720
Set Theme "GitHub Dark"
Set TypingSpeed 40ms

Type "npx exec-lens --demo --lens exec"
Sleep 400ms
Enter
Sleep 4s
Type "npx exec-lens examples/sso-enforcement-confluence.html --lens legal"
Sleep 400ms
Enter
Sleep 4s
