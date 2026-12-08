;; ===========================================================================
;; GROUP 00: SOCIAL DISCOURSE, POLITE GREETINGS & EXCHANGES
;; ===========================================================================
(group :id 0 :label "CORE_SOCIAL_DISCOURSE"
(sign :g 0 :w 0 :id "hello" :hex #x010201040 :viseme "hello"
(kf :idx 1 :shape :flat :pos [60 -55 28] :ori :outward :nmf (nmf :brows "raised"))
(kf :idx 2 :shape :flat :pos [85 -40 50] :ori :outward :aspect :standard :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 1 :id "thank-you" :hex #x010103040 :viseme "thank you"
  (kf :idx 1 :shape :flat :pos [0 -45 24] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [0 5 65]   :ori :outward :aspect :standard :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 2 :id "please" :hex #x010103040 :viseme "please"
  (kf :idx 1 :shape :flat :pos [0 -45 24] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [0 15 60]  :ori :outward :aspect :standard :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 3 :id "yes" :hex #x020002043 :viseme "yes"
  (kf :idx 1 :shape :fist :pos [35 -10 25] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :fist :pos [35 30 25]  :ori :outward :aspect :habitual :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 4 :id "no" :hex #x030007033 :viseme "no"
  (kf :idx 1 :shape :point :pos [35 -25 25] :ori :inward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :point :pos [35 0 25]   :ori :inward :aspect :habitual :nmf (nmf :brows "furrowed")))

(sign :g 0 :w 5 :id "good" :hex #x090407020 :viseme "good"
  (kf :idx 1 :shape :thumb-up :pos [25 0 25]  :ori :supine :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :thumb-up :pos [20 10 50] :ori :supine :aspect :standard :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 6 :id "sorry" :hex #x02030A031 :viseme "sorry"
  (kf :idx 1 :shape :fist :pos [-15 0 20]  :ori :inward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :fist :pos [-20 10 22] :ori :inward :aspect :durative :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 0 :w 7 :id "welcome" :hex #x010008031 :viseme "welcome"
  (kf :idx 1 :shape :flat :pos [65 0 30] :ori :inward :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [15 5 25] :ori :inward :aspect :durative :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 8 :id "goodbye" :hex #x010201041 :viseme "goodbye"
  (kf :idx 1 :shape :flat :pos [45 -50 30] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [75 -45 35] :ori :outward :aspect :durative :nmf (nmf :brows "raised" :tilt "tilt-right")))

(sign :g 0 :w 9 :id "how-are-you" :hex #x090303043 :viseme "how are you"
  (kf :idx 1 :shape :flat     :pos [-10 15 22] :ori :inward  :base-mode :mirror :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :thumb-up :pos [25 5 45]   :ori :outward :aspect :habitual :base-mode :mirror :nmf (nmf :brows "raised" :tilt "tilt-left")))

(sign :g 0 :w 10 :id "friend" :hex #x030407053 :viseme "friend"
  (kf :idx 1 :shape :point :pos [-45 -10 20] :ori :lateral :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [-55 5 16]   :ori :lateral :aspect :habitual :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 11 :id "family" :hex #x060004031 :viseme "family"
  (kf :idx 1 :shape :claw :pos [30 5 30] :ori :inward :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :claw :pos [0 15 25] :ori :inward :aspect :durative :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 12 :id "happy" :hex #x010302033 :viseme "happy"
  (kf :idx 1 :shape :flat :pos [-10 10 20] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [10 -25 30] :ori :inward :aspect :habitual :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 13 :id "sad" :hex #x010102031 :viseme "sad"
  (kf :idx 1 :shape :flat :pos [40 -50 25] :ori :inward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [20 25 20]  :ori :inward :aspect :durative :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 0 :w 14 :id "like" :hex #x010303030 :viseme "like"
  (kf :idx 1 :shape :flat :pos [-10 -5 20] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [5 -5 35]   :ori :inward :aspect :standard :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 15 :id "more" :hex #x010403020 :viseme "more"
  (kf :idx 1 :shape :flat :pos [-45 20 14] :ori :supine :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [-20 0 45]  :ori :supine :aspect :standard :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 16 :id "again" :hex #x050407013 :viseme "again"
  (kf :idx 1 :shape :v :pos [-45 -10 25] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :v :pos [-45 25 14]  :ori :prone :aspect :habitual :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 0 :w 17 :id "all" :hex #x010008021 :viseme "all"
  (kf :idx 1 :shape :flat :pos [60 -10 30] :ori :supine :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [-10 10 25] :ori :supine :aspect :durative :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))


)

;; ===========================================================================
;; GROUP 01: SCHOOL LIFE, CLASSROOM DIRECTIVES & DAILY ROUTINES
;; ===========================================================================
(group :id 1 :label "SCHOOL_AND_ROUTINES"
(sign :g 1 :w 0 :id "school" :hex #x010407013 :viseme "school"
(kf :idx 1 :shape :flat :pos [-45 20 12]  :ori :prone :nmf (nmf :brows "neutral"))
(kf :idx 2 :shape :flat :pos [-35 -10 25] :ori :prone :nmf (nmf :brows "neutral"))
(kf :idx 3 :shape :flat :pos [-45 20 12]  :ori :prone :aspect :habitual :nmf (nmf :brows "neutral")))

(sign :g 1 :w 1 :id "teacher" :hex #x060203040 :viseme "teacher"
  (kf :idx 1 :shape :claw   :pos [50 -65 28] :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [30 -20 65] :ori :outward :aspect :standard :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 1 :w 2 :id "learn" :hex #x060402031 :viseme "learn"
  (kf :idx 1 :shape :claw :pos [-45 25 14] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [15 -65 30] :ori :inward :aspect :durative :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 1 :w 3 :id "book" :hex #x010009020 :viseme "book"
  (kf :idx 1 :shape :flat :pos [-10 15 20] :ori :lateral :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [25 20 15]  :ori :supine  :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 1 :w 4 :id "read" :hex #x050402011 :viseme "read"
  (kf :idx 1 :shape :v :pos [-60 -25 20] :ori :prone :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [-50 35 18]  :ori :prone :aspect :durative :nmf (nmf :brows "neutral")))

(sign :g 1 :w 5 :id "write" :hex #x070401011 :viseme "write"
  (kf :idx 1 :shape :pinch :pos [-70 20 14] :ori :prone :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :pinch :pos [-30 25 14] :ori :prone :aspect :durative :nmf (nmf :brows "neutral")))

(sign :g 1 :w 6 :id "question" :hex #x030004043 :viseme "question"
  (kf :idx 1 :shape :point :pos [25 -35 30] :ori :outward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :point :pos [25 -5 30]  :ori :outward :nmf (nmf :brows "furrowed"))
  (kf :idx 3 :shape :point :pos [25 25 30]  :ori :outward :aspect :habitual :nmf (nmf :brows "raised")))

(sign :g 1 :w 7 :id "listen" :hex #x040807050 :viseme "listen"
  (kf :idx 1 :shape :claw :pos [75 -55 25] :ori :lateral :nmf (nmf :brows "raised" :tilt "tilt-right"))
  (kf :idx 2 :shape :claw :pos [65 -55 22] :ori :lateral :aspect :standard :nmf (nmf :brows "raised" :tilt "tilt-right")))

(sign :g 1 :w 8 :id "help" :hex #x090403020 :viseme "help"
  (kf :idx 1 :shape :thumb-up :pos [-40 30 14] :ori :supine :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :thumb-up :pos [-25 5 45]  :ori :supine :aspect :standard :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 1 :w 9 :id "start" :hex #x030409052 :viseme "start"
  (kf :idx 1 :shape :point :pos [-45 15 16] :ori :lateral :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [-35 10 25] :ori :lateral :aspect :intensive :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 1 :w 10 :id "stop" :hex #x010402012 :viseme "stop"
  (kf :idx 1 :shape :flat :pos [-40 -10 25] :ori :lateral :base-mode :vowel-board :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [-45 25 12]  :ori :prone   :aspect :intensive :base-mode :vowel-board :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 1 :w 11 :id "sit" :hex #x060402012 :viseme "sit"
  (kf :idx 1 :shape :claw :pos [-45 0 22]  :ori :prone :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [-45 25 14] :ori :prone :aspect :intensive :base-mode :vowel-board :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 1 :w 12 :id "stand" :hex #x050402011 :viseme "stand"
  (kf :idx 1 :shape :v :pos [-45 20 14]  :ori :prone :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :v :pos [-35 -25 30] :ori :prone :aspect :durative :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 1 :w 13 :id "wait" :hex #x010003041 :viseme "wait"
  (kf :idx 1 :shape :flat :pos [25 -10 45] :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [25 -5 55]  :ori :outward :aspect :durative :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 1 :w 14 :id "finish" :hex #x0A0001042 :viseme "finish"
  (kf :idx 1 :shape :flat   :pos [-10 5 25] :ori :inward  :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :spread :pos [45 20 35] :ori :outward :aspect :intensive :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 1 :w 15 :id "correct" :hex #x030407013 :viseme "correct"
  (kf :idx 1 :shape :point :pos [-42 -4 22] :ori :prone :base-mode :override :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [-45 18 16] :ori :prone :aspect :habitual :base-mode :override :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 1 :w 16 :id "wrong" :hex #x060107053 :viseme "wrong"
  (kf :idx 1 :shape :claw :pos [22 -46 22] :ori :lateral :nmf (nmf :brows "furrowed" :tilt "tilt-left"))
  (kf :idx 2 :shape :claw :pos [36 -40 32] :ori :outward :aspect :habitual :nmf (nmf :brows "furrowed" :tilt "shake")))

(sign :g 1 :w 17 :id "eat" :hex #x020107033 :viseme "eat"
  (kf :idx 1 :shape :fist :pos [5 -45 22] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [0 -46 24] :ori :inward :aspect :habitual :hold 150 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 1 :w 18 :id "drink" :hex #x040109051 :viseme "drink"
  (kf :idx 1 :shape :c-shape :pos [10 -38 20] :ori :lateral :hold 100 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [5 -44 24]  :ori :inward  :aspect :durative :hold 150 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 1 :w 19 :id "toilet" :hex #x030807033 :viseme "toilet"
  (kf :idx 1 :shape :point :pos [-35 -18 15] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-38 -18 12] :ori :inward :aspect :habitual :hold 150 :nmf (nmf :brows "neutral")))

(sign :g 1 :w 20 :id "wash" :hex #x02040A011 :viseme "wash"
  (kf :idx 1 :shape :fist :pos [-5 15 20] :ori :prone :base-mode :vowel-board :hold 130 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [5 12 22]  :ori :prone :aspect :durative :base-mode :vowel-board :hold 150 :nmf (nmf :brows "neutral")))

(sign :g 1 :w 21 :id "walk" :hex #x050006031 :viseme "walk"
  (kf :idx 1 :shape :v :pos [10 25 25] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [20 28 32] :ori :inward :aspect :durative :hold 150 :nmf (nmf :brows "neutral" :tilt "nod")))


)

;; ===========================================================================
;; GROUP 02: GRAMMATICAL MARKERS, INTERROGATIVES & PRO-FORMS
;; ===========================================================================
(group :id 2 :label "GRAMMAR_AND_PROFORMS"
(sign :g 2 :w 0 :id "look" :hex #x050203040 :viseme "look"
(kf :idx 1 :shape :v :pos [35 -45 25] :ori :outward :nmf (nmf :brows "raised"))
(kf :idx 2 :shape :v :pos [25 -25 65] :ori :outward :aspect :standard :nmf (nmf :brows "raised")))

(sign :g 2 :w 1 :id "give" :hex #x010003020 :viseme "give"
  (kf :idx 1 :shape :flat :pos [20 25 20]  :ori :supine  :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [10 -15 60] :ori :outward :aspect :standard :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 2 :w 2 :id "tell" :hex #x030103040 :viseme "tell"
  (kf :idx 1 :shape :point :pos [12 -52 24] :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [8 -25 58]  :ori :outward :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 2 :w 3 :id "ask" :hex #x030003040 :viseme "ask"
  (kf :idx 1 :shape :point :pos [15 10 30] :ori :outward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :point :pos [5 -15 62] :ori :outward :aspect :standard :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 2 :w 4 :id "show" :hex #x030403040 :viseme "show"
  (kf :idx 1 :shape :point :pos [-35 5 25]  :ori :outward :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-20 -20 55] :ori :outward :aspect :standard :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 2 :w 5 :id "explain" :hex #x0A0003041 :viseme "explain"
  (kf :idx 1 :shape :spread :pos [25 -10 45] :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw   :pos [10 5 30]   :ori :outward :aspect :durative :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 2 :w 6 :id "what" :hex #x010001021 :viseme "what"
  (kf :idx 1 :shape :flat :pos [15 10 30] :ori :supine :base-mode :mirror :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [45 15 35] :ori :supine :aspect :durative :base-mode :mirror :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 2 :w 7 :id "where" :hex #x010004021 :viseme "where"
  (kf :idx 1 :shape :flat :pos [20 15 25] :ori :supine :base-mode :mirror :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [40 15 35] :ori :supine :aspect :durative :base-mode :mirror :nmf (nmf :brows "furrowed" :tilt "tilt-left")))

(sign :g 2 :w 8 :id "who" :hex #x030104043 :viseme "who"
  (kf :idx 1 :shape :point :pos [30 -45 24] :ori :outward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :point :pos [25 -40 26] :ori :outward :aspect :habitual :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 2 :w 9 :id "why" :hex #x030307030 :viseme "why"
  (kf :idx 1 :shape :point :pos [-20 -10 20] :ori :inward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :point :pos [-5 -20 35]  :ori :inward :aspect :standard :nmf (nmf :brows "furrowed" :tilt "tilt-right")))

(sign :g 2 :w 10 :id "when" :hex #x0A0103041 :viseme "when"
  (kf :idx 1 :shape :spread :pos [45 -50 25] :ori :outward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :spread :pos [55 -35 45] :ori :outward :aspect :durative :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 2 :w 11 :id "how" :hex #x010009022 :viseme "how"
  (kf :idx 1 :shape :claw :pos [-10 10 25] :ori :prone  :base-mode :mirror :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [25 20 35]  :ori :supine :aspect :intensive :base-mode :mirror :nmf (nmf :brows "furrowed" :tilt "tilt-left")))

(sign :g 2 :w 12 :id "me" :hex #x030307030 :viseme "me"
  (kf :idx 1 :shape :point :pos [10 0 15] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [0 10 8]  :ori :inward :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 2 :w 13 :id "you" :hex #x030003040 :viseme "you"
  (kf :idx 1 :shape :point :pos [10 -10 35] :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [0 -20 65]  :ori :outward :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 2 :w 14 :id "they" :hex #x030601041 :viseme "they"
  (kf :idx 1 :shape :point :pos [-45 -5 35] :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [45 -5 35]  :ori :outward :aspect :durative :nmf (nmf :brows "neutral")))

(sign :g 2 :w 15 :id "understand" :hex #x030202044 :viseme "understand"
  (kf :idx 1 :shape :fist  :pos [32 -48 18] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [32 -72 25] :ori :outward :aspect :accelerative :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 2 :w 16 :id "agree" :hex #x010402012 :viseme "agree"
  (kf :idx 1 :shape :point :pos [30 -52 20] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat  :pos [-30 15 22] :ori :prone  :aspect :intensive :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 2 :w 17 :id "disagree" :hex #x030007033 :viseme "disagree"
  (kf :idx 1 :shape :point :pos [30 -52 20] :ori :inward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :point :pos [0 5 28]    :ori :inward :aspect :habitual :base-mode :mirror :nmf (nmf :brows "furrowed" :tilt "shake")))

(sign :g 2 :w 18 :id "think" :hex #x030207033 :viseme "think"
  (kf :idx 1 :shape :point :pos [28 -52 22] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [28 -50 20] :ori :inward :aspect :habitual :nmf (nmf :brows "raised")))

(sign :g 2 :w 19 :id "know" :hex #x010207033 :viseme "know"
  (kf :idx 1 :shape :flat :pos [25 -55 22] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [25 -53 20] :ori :inward :aspect :habitual :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 2 :w 20 :id "want" :hex #x060003021 :viseme "want"
  (kf :idx 1 :shape :claw :pos [25 0 45]  :ori :supine :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :claw :pos [20 20 25] :ori :supine :aspect :durative :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 2 :w 21 :id "can" :hex #x020002012 :viseme "can"
  (kf :idx 1 :shape :fist :pos [25 15 25] :ori :prone :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :fist :pos [25 38 25] :ori :prone :aspect :intensive :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 2 :w 22 :id "cannot" :hex #x030402012 :viseme "cannot"
  (kf :idx 1 :shape :point :pos [-25 -5 25] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :point :pos [-25 30 25] :ori :prone :aspect :intensive :base-mode :vowel-board :nmf (nmf :brows "furrowed" :tilt "shake")))

(sign :g 2 :w 23 :id "if" :hex #x030107033 :viseme "if"
  (kf :idx 1 :shape :point :pos [30 -45 20] :ori :inward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [30 -43 18] :ori :inward :aspect :habitual :nmf (nmf :brows "raised")))


)

;; ===========================================================================
;; GROUP 03: TEMPORAL HORIZON & TIMELINE (CHRONOLOGICAL REPERTOIRE)
;; ===========================================================================
(group :id 3 :label "TEMPORAL_HORIZON"
(sign :g 3 :w 0 :id "yesterday" :hex #x090103031 :viseme "yesterday"
(kf :idx 1 :shape :fist :pos [45 -45 22]  :ori :inward :nmf (nmf :brows "neutral"))
(kf :idx 2 :shape :fist :pos [60 -60 -10] :ori :inward :aspect :durative :nmf (nmf :brows "neutral" :tilt "tilt-right")))

(sign :g 3 :w 1 :id "today" :hex #x010002023 :viseme "today"
  (kf :idx 1 :shape :flat :pos [35 15 25] :ori :supine :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [35 40 25] :ori :supine :aspect :habitual :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 3 :w 2 :id "tomorrow" :hex #x090103041 :viseme "tomorrow"
  (kf :idx 1 :shape :fist :pos [42 -40 18] :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [30 -30 52] :ori :outward :aspect :durative :nmf (nmf :brows "neutral")))

(sign :g 3 :w 3 :id "now" :hex #x010002012 :viseme "now"
  (kf :idx 1 :shape :flat :pos [30 10 25] :ori :prone :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [30 35 25] :ori :prone :aspect :intensive :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 3 :w 4 :id "future" :hex #x010203041 :viseme "future"
  (kf :idx 1 :shape :flat :pos [35 -55 22] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [20 -35 70] :ori :outward :aspect :durative :nmf (nmf :brows "raised")))

(sign :g 3 :w 5 :id "past" :hex #x010203031 :viseme "past"
  (kf :idx 1 :shape :flat :pos [40 -30 20]  :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [55 -50 -15] :ori :inward :aspect :durative :nmf (nmf :brows "neutral" :tilt "tilt-right")))

(sign :g 3 :w 6 :id "morning" :hex #x0A0402021 :viseme "morning"
  (kf :idx 1 :shape :flat   :pos [-10 35 20] :ori :supine :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [0 -20 32]  :ori :supine :aspect :durative :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 3 :w 7 :id "afternoon" :hex #x010402011 :viseme "afternoon"
  (kf :idx 1 :shape :flat :pos [15 -30 30] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [25 5 30]   :ori :prone :aspect :durative :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 3 :w 8 :id "time" :hex #x030407013 :viseme "time"
  (kf :idx 1 :shape :point :pos [-55 35 10] :ori :prone :base-shift [-20 20 0] :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-50 15 20] :ori :prone :base-shift [-20 20 0] :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [-55 35 10] :ori :prone :aspect :habitual :base-shift [-20 20 0] :nmf (nmf :brows "neutral")))


)

;; ===========================================================================
;; GROUP 04: STEM CONCEPTS, FORCES & CELESTIAL MECHANICS
;; ===========================================================================
(group :id 4 :label "STEM_AND_CELESTIAL"
(sign :g 4 :w 0 :id "gravity" :hex #x010402012 :viseme "gravity"
(kf :idx 1 :shape :flat :pos [-20 -20 30] :ori :prone :base-shift [-10 25 0] :nmf (nmf :brows "furrowed"))
(kf :idx 2 :shape :flat :pos [-40 30 15]  :ori :prone :aspect :intensive :base-shift [-10 25 0] :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 4 :w 1 :id "fast" :hex #x030403044 :viseme "fast"
  (kf :idx 1 :shape :point :pos [-45 0 20]  :ori :outward :base-shift [-15 10 0] :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [10 -10 50] :ori :outward :aspect :accelerative :base-shift [-15 10 0] :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 4 :w 2 :id "orbit" :hex #x030004011 :viseme "orbit"
  (kf :idx 1 :shape :point :pos [-40 10 15] :ori :prone :base-shift [-15 20 0] :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [25 15 45]  :ori :prone :base-shift [-15 20 0] :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [-35 10 20] :ori :prone :aspect :durative :base-shift [-15 20 0] :nmf (nmf :brows "neutral")))

(sign :g 4 :w 3 :id "force" :hex #x010003042 :viseme "force"
  (kf :idx 1 :shape :flat :pos [0 -10 20] :ori :outward :base-shift [-30 0 0] :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [0 -5 65]  :ori :outward :aspect :intensive :base-shift [-30 0 0] :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 4 :w 4 :id "energy" :hex #x060802031 :viseme "energy"
  (kf :idx 1 :shape :claw :pos [40 -15 20] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [25 25 25]  :ori :inward :aspect :durative :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 4 :w 5 :id "water" :hex #x030107033 :viseme "water"
  (kf :idx 1 :shape :point :pos [25 -45 22] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [32 -42 26] :ori :inward :aspect :habitual :nmf (nmf :brows "neutral")))

(sign :g 4 :w 6 :id "light" :hex #x0A0205041 :viseme "light"
  (kf :idx 1 :shape :pinch  :pos [50 -55 25] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :spread :pos [30 -10 55] :ori :outward :aspect :durative :nmf (nmf :brows "raised")))

(sign :g 4 :w 7 :id "sun" :hex #x0A0505041 :viseme "sun"
  (kf :idx 1 :shape :point  :pos [20 -70 30] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :spread :pos [35 -40 50] :ori :outward :aspect :durative :nmf (nmf :brows "raised" :tilt "tilt-right")))

(sign :g 4 :w 8 :id "planet" :hex #x060404011 :viseme "planet"
  (kf :idx 1 :shape :claw :pos [-25 0 25] :ori :prone :base-shift [-10 10 0] :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [35 10 30] :ori :prone :aspect :durative :base-shift [-10 10 0] :nmf (nmf :brows "neutral")))

(sign :g 4 :w 9 :id "earth" :hex #x060009051 :viseme "earth"
  (kf :idx 1 :shape :claw :pos [-10 5 30] :ori :lateral :base-shift [-30 0 0] :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [15 15 32] :ori :lateral :aspect :durative :base-shift [-30 -10 0] :nmf (nmf :brows "neutral" :tilt "tilt-left")))

(sign :g 4 :w 10 :id "moon" :hex #x040202041 :viseme "moon"
  (kf :idx 1 :shape :claw :pos [55 -50 28] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :claw :pos [70 -70 35] :ori :outward :aspect :durative :nmf (nmf :brows "raised" :tilt "tilt-right")))

(sign :g 4 :w 11 :id "science" :hex #x040009013 :viseme "science"
  (kf :idx 1 :shape :c-shape :pos [18 8 28] :ori :medial :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [32 6 24] :ori :medial :aspect :habitual :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :c-shape :pos [18 8 28] :ori :medial :aspect :habitual :nmf (nmf :brows "neutral")))

(sign :g 4 :w 28 :id "chemistry" :hex #x040009023 :viseme "chemistry"
  (kf :idx 1 :shape :c-shape :pos [28 0 30] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [14 14 34] :ori :prone :aspect :habitual :nmf (nmf :brows "neutral")))

(sign :g 4 :w 29 :id "biology" :hex #x070403021 :viseme "biology"
  (kf :idx 1 :shape :pinch :pos [-15 24 22] :ori :supine :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [5 -28 32] :ori :supine :aspect :durative :nmf (nmf :brows "raised")))

(sign :g 4 :w 30 :id "physics" :hex #x020003042 :viseme "physics"
  (kf :idx 1 :shape :fist :pos [22 4 28] :ori :inward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [54 -4 44] :ori :outward :aspect :intensive :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 4 :w 12 :id "maths" :hex #x010407013 :viseme "maths"
  (kf :idx 1 :shape :flat :pos [-50 25 12] :ori :prone :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-40 20 12] :ori :prone :aspect :habitual :nmf (nmf :brows "neutral")))

(sign :g 4 :w 13 :id "number" :hex #x070407053 :viseme "number"
  (kf :idx 1 :shape :pinch :pos [-65 -10 18] :ori :lateral :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :pinch :pos [-55 10 18]  :ori :lateral :aspect :habitual :nmf (nmf :brows "neutral")))

(sign :g 4 :w 14 :id "equal" :hex #x030407032 :viseme "equal"
  (kf :idx 1 :shape :point :pos [-35 0 20]  :ori :inward :hold 150 :base-shift [0 15 0] :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-35 15 20] :ori :inward :aspect :intensive :hold 100 :base-shift [0 15 0] :nmf (nmf :brows "neutral")))

(sign :g 4 :w 15 :id "big" :hex #x060001052 :viseme "big"
  (kf :idx 1 :shape :claw :pos [-10 0 25]  :ori :lateral :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :claw :pos [75 -15 40] :ori :lateral :aspect :intensive :base-mode :mirror :nmf (nmf :mouth "huge" :brows "raised" :tilt "nod")))

(sign :g 4 :w 16 :id "small" :hex #x070203042 :viseme "small"
  (kf :idx 1 :shape :pinch :pos [35 -35 30] :ori :outward :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :pinch :pos [30 -30 35] :ori :outward :aspect :intensive :nmf (nmf :mouth "tiny" :brows "furrowed" :tilt "nod")))

(sign :g 4 :w 17 :id "slow" :hex #x010402011 :viseme "slow"
  (kf :idx 1 :shape :flat :pos [-65 35 10] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-30 15 16] :ori :prone :aspect :durative :base-mode :vowel-board :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 4 :w 18 :id "pressure" :hex #x010003012 :viseme "pressure"
  (kf :idx 1 :shape :flat :pos [0 -5 22]  :ori :prone :base-mode :mirror :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [0 15 22]  :ori :prone :aspect :intensive :hold 200 :base-mode :mirror :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 4 :w 19 :id "current" :hex #x030401051 :viseme "current"
  (kf :idx 1 :shape :point :pos [-45 15 20] :ori :lateral :base-mode :base-hold :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [35 10 25]  :ori :lateral :aspect :durative :hold 160 :base-mode :base-hold :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 4 :w 20 :id "voltage" :hex #x050003052 :viseme "voltage"
  (kf :idx 1 :shape :v :pos [-15 0 25] :ori :lateral :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [30 -5 35] :ori :outward :aspect :intensive :hold 180 :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 4 :w 21 :id "resistance" :hex #x020403032 :viseme "resistance"
  (kf :idx 1 :shape :fist :pos [-10 10 20] :ori :inward :base-mode :base-hold :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :fist :pos [-5 12 22]  :ori :inward :aspect :intensive :hold 220 :base-mode :base-hold :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 4 :w 22 :id "atom" :hex #x070008011 :viseme "atom"
  (kf :idx 1 :shape :pinch :pos [0 -25 25]  :ori :prone :base-mode :base-hold :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :pinch :pos [30 25 35]  :ori :outward :aspect :durative :hold 180 :base-mode :base-hold :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 4 :w 23 :id "velocity" :hex #x030001051 :viseme "velocity"
  (kf :idx 1 :shape :point :pos [-25 5 20]  :ori :lateral :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [45 -15 55] :ori :lateral :aspect :durative :hold 170 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 4 :w 24 :id "acceleration" :hex #x010001052 :viseme "fast"
  (kf :idx 1 :shape :flat :pos [-30 10 18] :ori :lateral :hold 140 :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [55 -20 70] :ori :lateral :aspect :intensive :hold 200 :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 4 :w 25 :id "fraction" :hex #x030007012 :viseme "fraction"
  (kf :idx 1 :shape :point :pos [15 -30 25] :ori :prone :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat  :pos [0 5 25]    :ori :prone :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [15 35 22]  :ori :prone :aspect :intensive :hold 160 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 4 :w 26 :id "slope" :hex #x010403052 :viseme "slope"
  (kf :idx 1 :shape :flat :pos [-20 20 20] :ori :prone :base-mode :base-hold :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [25 -25 40] :ori :lateral :aspect :intensive :hold 200 :base-mode :base-hold :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 4 :w 27 :id "pendulum" :hex #x030408011 :viseme "pendulum"
  (kf :idx 1 :shape :point :pos [-35 20 25] :ori :prone :base-mode :base-hold :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [35 20 25]  :ori :prone :aspect :durative :hold 180 :base-mode :base-hold :nmf (nmf :brows "neutral" :tilt "nod")))


)

;; ===========================================================================
;; GROUP 05: SACRAMENTAL FAITH & THEOLOGICAL REGISTER
;; ===========================================================================
(group :id 5 :label "SACRAMENTAL_FAITH"
(sign :g 5 :w 0 :id "jesus" :hex #x030407033 :viseme "Jesus"
(kf :idx 1 :shape :point :pos [-50 30 12] :ori :inward :nmf (nmf :brows "neutral"))
(kf :idx 2 :shape :point :pos [35 25 14]  :ori :inward :aspect :habitual :base-shift [20 -10 0] :nmf (nmf :mouth "Christ" :brows "neutral")))

(sign :g 5 :w 1 :id "god" :hex #x030502041 :viseme "God"
  (kf :idx 1 :shape :point :pos [25 -50 25] :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [30 -85 35] :ori :outward :aspect :durative :nmf (nmf :brows "raised")))

(sign :g 5 :w 2 :id "pray" :hex #x010307051 :viseme "pray"
  (kf :idx 1 :shape :flat :pos [-15 -15 25] :ori :lateral :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-15 5 30]   :ori :lateral :aspect :durative :nmf (nmf :mouth "Amen" :brows "neutral" :tilt "nod")))

(sign :g 5 :w 3 :id "church" :hex #x010307053 :viseme "church"
  (kf :idx 1 :shape :flat :pos [-5 -40 22] :ori :lateral :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-5 -30 22] :ori :lateral :aspect :habitual :nmf (nmf :brows "neutral")))

(sign :g 4 :w 4 :id "cross" :hex #x030202041 :viseme "cross"
  (kf :idx 1 :shape :point :pos [0 -60 25]   :ori :outward :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [0 35 25]    :ori :outward :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [-45 -15 22] :ori :outward :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 4 :shape :point :pos [45 -15 22]  :ori :outward :aspect :durative :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 5 :w 5 :id "bible" :hex #x010009021 :viseme "holy"
  (kf :idx 1 :shape :flat :pos [-10 15 20] :ori :lateral :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [25 20 15]  :ori :supine  :aspect :durative :base-shift [-30 0 0] :nmf (nmf :mouth "book" :brows "neutral")))

(sign :g 5 :w 6 :id "holy" :hex #x010302021 :viseme "holy"
  (kf :idx 1 :shape :flat :pos [-10 0 20]  :ori :supine :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [15 -45 30] :ori :supine :aspect :durative :nmf (nmf :brows "raised")))

(sign :g 5 :w 7 :id "love" :hex #x020307031 :viseme "love"
  (kf :idx 1 :shape :fist :pos [10 10 15]   :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [-25 -5 22]  :ori :inward :aspect :durative :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 5 :w 8 :id "peace" :hex #x010001011 :viseme "peace"
  (kf :idx 1 :shape :flat :pos [-10 5 20]  :ori :prone :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [55 30 20]  :ori :prone :aspect :durative :base-shift [-40 20 0] :nmf (nmf :brows "neutral")))

(sign :g 5 :w 9 :id "chalice" :hex #x060002031 :viseme "chalice"
  (kf :idx 1 :shape :claw :pos [0 15 25]   :ori :inward :base-mode :base-hold :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :claw :pos [0 -45 45]  :ori :inward :aspect :durative :hold 250 :base-mode :base-hold :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 5 :w 10 :id "tabernacle" :hex #x010009051 :viseme "tabernacle"
  (kf :idx 1 :shape :flat :pos [25 -10 30] :ori :lateral :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [0 10 28]   :ori :inward :aspect :durative :hold 220 :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 5 :w 11 :id "eucharist" :hex #x070502031 :viseme "eucharist"
  (kf :idx 1 :shape :pinch :pos [10 -40 35] :ori :inward :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :pinch :pos [-10 5 22]  :ori :inward :aspect :durative :hold 240 :base-mode :vowel-board :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 5 :w 12 :id "consecrate" :hex #x010003011 :viseme "consecrate"
  (kf :idx 1 :shape :flat :pos [0 5 35]  :ori :prone :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [0 20 35] :ori :prone :aspect :durative :hold 240 :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 5 :w 13 :id "incense" :hex #x020008031 :viseme "incense"
  (kf :idx 1 :shape :fist :pos [20 -10 45] :ori :inward :hold 140 :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :fist :pos [10 15 25]  :ori :inward :aspect :durative :hold 180 :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 5 :w 14 :id "genuflect" :hex #x050402011 :viseme "genuflect"
  (kf :idx 1 :shape :v :pos [0 -10 25] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :v :pos [0 35 25]  :ori :prone :aspect :durative :hold 240 :base-mode :vowel-board :nmf (nmf :brows "neutral" :tilt "nod")))


)

;; ===========================================================================
;; GROUP 06: BSL LEVEL 6 MORPHOLOGICAL CLASSIFIERS & TOPOLOGY
;; ===========================================================================
(group :id 6 :label "LEVEL_6_CLASSIFIERS_AND_TOPOLOGY"
(sign :g 6 :w 0 :id "cl-entity-move" :hex #x030601041 :viseme ""
(kf :idx 1 :shape :point :pos [-40 0 25]  :ori :outward :nmf (nmf :brows "neutral" :tilt "tilt-left"))
(kf :idx 2 :shape :point :pos [40 -10 40] :ori :outward :aspect :durative :nmf (nmf :brows "neutral" :tilt "tilt-right")))

(sign :g 6 :w 1 :id "cl-flat-boundary" :hex #x010003051 :viseme ""
  (kf :idx 1 :shape :flat :pos [15 0 35]   :ori :lateral :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [10 -15 65] :ori :lateral :aspect :durative :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 6 :w 2 :id "cl-person-approach" :hex #x050706031 :viseme "mm"
  (kf :idx 1 :shape :v :pos [35 -20 60] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [10 15 25]  :ori :inward :aspect :durative :hold 150 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 6 :w 3 :id "cl-cylinder" :hex #x040002051 :viseme "puff"
  (kf :idx 1 :shape :c-shape :pos [0 25 25]  :ori :lateral :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [0 -35 28] :ori :lateral :aspect :durative :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 6 :w 4 :id "role-shift-left" :hex #x010609051 :viseme ""
  (kf :idx 1 :shape :flat :pos [0 15 20]   :ori :lateral :nmf (nmf :brows "neutral" :tilt "neutral"))
  (kf :idx 2 :shape :flat :pos [-20 15 20] :ori :lateral :aspect :durative :nmf (nmf :brows "raised" :tilt "tilt-left")))

(sign :g 6 :w 5 :id "role-shift-right" :hex #x010709051 :viseme ""
  (kf :idx 1 :shape :flat :pos [0 15 20]  :ori :lateral :nmf (nmf :brows "neutral" :tilt "neutral"))
  (kf :idx 2 :shape :flat :pos [20 15 20] :ori :lateral :aspect :durative :nmf (nmf :brows "raised" :tilt "tilt-right")))

(sign :g 6 :w 6 :id "topic-mark" :hex #x010003021 :viseme ""
  (kf :idx 1 :shape :flat :pos [20 5 30]  :ori :supine :hold 250 :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat :pos [20 18 32] :ori :supine :aspect :durative :hold 100 :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 6 :w 7 :id "buoy-pointer" :hex #x030600031 :viseme ""
  (kf :idx 1 :shape :point :pos [-40 10 25] :ori :inward :hold 400 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-40 10 25] :ori :inward :aspect :durative :hold 400 :nmf (nmf :brows "neutral")))

(sign :g 6 :w 8 :id "not-like" :hex #x010301012 :viseme "not"
  (kf :idx 1 :shape :flat :pos [-10 -5 20] :ori :inward :hold 100 :nmf (nmf :mouth "like" :brows "furrowed"))
  (kf :idx 2 :shape :flat :pos [35 15 35]  :ori :prone  :aspect :intensive :hold 180 :nmf (nmf :brows "furrowed" :tilt "shake")))

(sign :g 6 :w 9 :id "dir-give" :hex #x010103021 :viseme "give"
  (kf :idx 1 :shape :flat :pos [20 30 15]  :ori :supine :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -20 65]  :ori :supine :aspect :durative :hold 160 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 6 :w 10 :id "dir-bless" :hex #x010502011 :viseme "bless"
  (kf :idx 1 :shape :flat   :pos [0 -45 50] :ori :prone :base-mode :base-hold :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :spread :pos [10 -20 40] :ori :prone :base-mode :base-hold :nmf (nmf :brows "raised"))
  (kf :idx 3 :shape :flat   :pos [20 30 15] :ori :prone :aspect :durative :hold 240 :base-mode :base-hold :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 6 :w 11 :id "cl-base-hold" :hex #x010600051 :viseme ""
  (kf :idx 1 :shape :flat :pos [-35 15 20] :ori :lateral :hold 300 :base-mode :base-hold :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-35 15 20] :ori :lateral :aspect :durative :hold 300 :base-mode :base-hold :nmf (nmf :brows "neutral")))

(sign :g 6 :w 12 :id "why-rhq" :hex #x030301041 :viseme "why"
  (kf :idx 1 :shape :point :pos [-20 -10 20] :ori :inward :hold 140 :nmf (nmf :brows "raised" :tilt "tilt-right"))
  (kf :idx 2 :shape :point :pos [-5 -20 35]  :ori :inward :aspect :durative :hold 220 :nmf (nmf :brows "raised" :tilt "tilt-right")))

(sign :g 6 :w 13 :id "reason" :hex #x030203040 :viseme "reason"
  (kf :idx 1 :shape :point :pos [45 -65 25] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [25 -20 50] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 6 :w 14 :id "suppose" :hex #x030207031 :viseme "suppose"
  (kf :idx 1 :shape :point :pos [42 -60 24] :ori :inward :hold 140 :nmf (nmf :brows "raised" :tilt "tilt-left"))
  (kf :idx 2 :shape :point :pos [40 -55 28] :ori :inward :aspect :durative :hold 200 :nmf (nmf :brows "raised" :tilt "tilt-left")))

(sign :g 6 :w 15 :id "result" :hex #x010003010 :viseme "result"
  (kf :idx 1 :shape :flat :pos [0 -15 25]  :ori :inward  :base-mode :mirror :hold 100 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [20 10 55]  :ori :supine  :aspect :standard  :base-mode :mirror :hold 220 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 6 :w 16 :id "compare" :hex #x010609021 :viseme "compare"
  (kf :idx 1 :shape :flat :pos [-35 -10 35] :ori :prone :base-mode :mirror :hold 150 :nmf (nmf :brows "raised" :tilt "tilt-left"))
  (kf :idx 2 :shape :flat :pos [45 10 35]   :ori :prone :aspect :durative  :base-mode :mirror :hold 180 :nmf (nmf :brows "raised" :tilt "tilt-right")))

(sign :g 6 :w 17 :id "prove" :hex #x010405012 :viseme "prove"
  (kf :idx 1 :shape :flat :pos [-40 -15 28] :ori :prone :base-mode :vowel-board :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-45 22 14]  :ori :prone :aspect :intensive    :base-mode :vowel-board :hold 240 :nmf (nmf :brows "neutral" :tilt "nod")))


)

;; ===========================================================================
;; GROUP 07: GEOMETRY, TRIGONOMETRY & MATHEMATICAL LOGIC
;; ===========================================================================
(group :id 7 :label "GEOMETRY_AND_MATH"
(sign :g 7 :w 0 :id "triangle" :hex #x030006041 :viseme "triangle"
(kf :idx 1 :shape :point :pos [0 -25 35]   :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
(kf :idx 2 :shape :point :pos [25 15 35]   :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
(kf :idx 3 :shape :point :pos [0 15 35]    :ori :outward :aspect :durative :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 1 :id "circle" :hex #x030004041 :viseme "circle"
  (kf :idx 1 :shape :point :pos [0 -30 35]   :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [25 -5 35]   :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [0 20 35]    :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 4 :shape :point :pos [-25 -5 35]  :ori :outward :aspect :durative :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 2 :id "square" :hex #x030006041 :viseme "square"
  (kf :idx 1 :shape :point :pos [-20 -20 35] :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [20 -20 35]  :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [20 20 35]   :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 4 :shape :point :pos [-20 20 35]  :ori :outward :aspect :durative :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 3 :id "angle" :hex #x050403042 :viseme "angle"
  (kf :idx 1 :shape :v     :pos [-15 10 25]  :ori :outward :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v     :pos [25 -10 35]  :ori :outward :aspect :intensive :hold 180 :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 7 :w 4 :id "line" :hex #x030001041 :viseme "line"
  (kf :idx 1 :shape :point :pos [-30 0 30]   :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [30 0 30]    :ori :outward :aspect :durative :hold 140 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 5 :id "parallel" :hex #x030001041 :viseme "parallel"
  (kf :idx 1 :shape :point :pos [-15 -10 30] :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [25 -10 30]  :ori :outward :aspect :durative :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 7 :w 6 :id "hypotenuse" :hex #x010403051 :viseme "hypotenuse"
  (kf :idx 1 :shape :flat  :pos [-25 20 25]  :ori :lateral :base-mode :base-hold :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat  :pos [25 -25 45]  :ori :lateral :aspect :durative :hold 220 :base-mode :base-hold :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 7 :w 7 :id "area" :hex #x010008021 :viseme "area"
  (kf :idx 1 :shape :flat  :pos [-20 10 25]  :ori :supine :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat  :pos [25 15 25]   :ori :supine :aspect :durative :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 8 :id "calculate" :hex #x0A0009013 :viseme "calculate"
  (kf :idx 1 :shape :spread :pos [-20 0 25]  :ori :prone :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [20 0 25]   :ori :prone :aspect :habitual :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 9 :id "add" :hex #x020002012 :viseme "plus"
  (kf :idx 1 :shape :flat  :pos [0 -15 30]   :ori :prone :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat  :pos [0 15 25]    :ori :prone :aspect :intensive :hold 160 :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 7 :w 10 :id "subtract" :hex #x010402012 :viseme "minus"
  (kf :idx 1 :shape :flat  :pos [-25 10 22]  :ori :lateral :base-mode :vowel-board :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :flat  :pos [25 10 22]   :ori :lateral :aspect :intensive :hold 160 :base-mode :vowel-board :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 7 :w 11 :id "multiply" :hex #x050007043 :viseme "multiply"
  (kf :idx 1 :shape :v     :pos [-15 5 28]   :ori :outward :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v     :pos [0 5 28]     :ori :outward :aspect :habitual :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 12 :id "divide" :hex #x030401012 :viseme "divide"
  (kf :idx 1 :shape :point :pos [0 -15 25]   :ori :prone :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat  :pos [0 5 25]     :ori :lateral :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [0 25 25]    :ori :prone :aspect :intensive :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 7 :w 13 :id "pythagoras" :hex #x030006041 :viseme "triangle"
  (kf :idx 1 :shape :point :pos [0 -25 35]   :ori :outward :base-mode :mirror :nmf (nmf :mouth "Pythagoras" :brows "raised"))
  (kf :idx 2 :shape :point :pos [25 15 35]   :ori :outward :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 3 :shape :flat  :pos [0 15 35]    :ori :supine :aspect :intensive :hold 250 :base-mode :vowel-board :nmf (nmf :mouth "theorem" :brows "raised" :tilt "nod")))

(sign :g 7 :w 14 :id "theorem" :hex #x010405012 :viseme "rule"
  (kf :idx 1 :shape :point :pos [-40 -10 25] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat  :pos [-45 20 15]  :ori :prone :aspect :intensive :hold 220 :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 7 :w 15 :id "right-angle" :hex #x010403042 :viseme "square"
  (kf :idx 1 :shape :flat  :pos [0 0 25]     :ori :outward :base-mode :base-hold :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [15 15 30]   :ori :outward :aspect :intensive :hold 200 :base-mode :base-hold :nmf (nmf :brows "raised" :tilt "nod")))


)

;; ===========================================================================
;; GROUP 08: ASTRONOMY, PLANETARY BODIES & INTERACTIVE SIM LAB
;; ===========================================================================
(group :id 8 :label "ASTRONOMY_AND_SIMULATION"
(sign :g 8 :w 0 :id "mercury" :hex #x070107051 :viseme "mercury"
(kf :idx 1 :shape :pinch :pos [25 -40 24]  :ori :lateral :nmf (nmf :mouth "mercury" :brows "neutral"))
(kf :idx 2 :shape :pinch :pos [25 -25 24]  :ori :lateral :aspect :durative :hold 160 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 8 :w 1 :id "venus" :hex #x010103041 :viseme "venus"
  (kf :idx 1 :shape :flat  :pos [30 -45 25]  :ori :outward :nmf (nmf :mouth "venus" :brows "raised"))
  (kf :idx 2 :shape :flat  :pos [25 -25 45]  :ori :outward :aspect :durative :hold 160 :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 8 :w 2 :id "mars" :hex #x020003042 :viseme "mars"
  (kf :idx 1 :shape :fist  :pos [15 -10 30]  :ori :outward :nmf (nmf :mouth "mars" :brows "furrowed"))
  (kf :idx 2 :shape :fist  :pos [25 10 35]   :ori :outward :aspect :intensive :hold 180 :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 8 :w 3 :id "jupiter" :hex #x060001052 :viseme "jupiter"
  (kf :idx 1 :shape :claw  :pos [-10 0 25]   :ori :lateral :base-mode :mirror :nmf (nmf :mouth "jupiter" :brows "raised"))
  (kf :idx 2 :shape :claw  :pos [65 -15 45]  :ori :lateral :aspect :intensive :hold 240 :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 8 :w 4 :id "saturn" :hex #x030004011 :viseme "saturn"
  (kf :idx 1 :shape :claw  :pos [0 10 30]    :ori :prone :base-mode :base-hold :nmf (nmf :mouth "saturn" :brows "neutral"))
  (kf :idx 2 :shape :point :pos [35 10 30]   :ori :prone :aspect :durative :hold 200 :base-mode :base-hold :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 8 :w 5 :id "uranus" :hex #x040202041 :viseme "uranus"
  (kf :idx 1 :shape :c-shape :pos [30 -50 25] :ori :outward :nmf (nmf :mouth "uranus" :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [35 -30 40] :ori :outward :aspect :durative :hold 160 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 8 :w 6 :id "neptune" :hex #x030001041 :viseme "neptune"
  (kf :idx 1 :shape :spread :pos [0 15 25]   :ori :outward :nmf (nmf :mouth "neptune" :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [0 -25 35]  :ori :outward :aspect :durative :hold 180 :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 8 :w 7 :id "solar-system" :hex #x0A0505041 :viseme "sun"
  (kf :idx 1 :shape :point :pos [20 -60 30]  :ori :outward :nmf (nmf :mouth "sun" :brows "raised"))
  (kf :idx 2 :shape :claw  :pos [0 15 35]    :ori :prone :base-mode :mirror :nmf (nmf :mouth "all" :brows "raised"))
  (kf :idx 3 :shape :claw  :pos [45 15 35]   :ori :prone :aspect :durative :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 8 :w 8 :id "space" :hex #x010008021 :viseme "space"
  (kf :idx 1 :shape :flat  :pos [-45 0 30]   :ori :supine :base-mode :mirror :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :flat  :pos [55 0 30]    :ori :supine :aspect :durative :hold 220 :base-mode :mirror :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 8 :w 9 :id "rotate" :hex #x030004011 :viseme "turn"
  (kf :idx 1 :shape :point :pos [-20 10 25]  :ori :prone :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [20 10 25]   :ori :prone :aspect :habitual :hold 160 :base-mode :mirror :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 8 :w 10 :id "drag" :hex #x060003051 :viseme "pull"
  (kf :idx 1 :shape :claw  :pos [-25 15 30]  :ori :lateral :nmf (nmf :brows "furrowed"))
  (kf :idx 2 :shape :claw  :pos [35 15 30]   :ori :lateral :aspect :durative :hold 180 :nmf (nmf :brows "furrowed" :tilt "nod")))

(sign :g 8 :w 11 :id "select" :hex #x070002012 :viseme "choose"
  (kf :idx 1 :shape :pinch :pos [15 -10 35]  :ori :prone :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :pinch :pos [15 15 25]   :ori :prone :aspect :intensive :hold 150 :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 8 :w 12 :id "slider" :hex #x070001051 :viseme "slide"
  (kf :idx 1 :shape :pinch :pos [-30 10 25]  :ori :lateral :base-mode :base-hold :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :pinch :pos [30 10 25]   :ori :lateral :aspect :durative :hold 160 :base-mode :base-hold :nmf (nmf :brows "neutral" :tilt "nod")))

(sign :g 8 :w 13 :id "reset" :hex #x050407013 :viseme "again"
  (kf :idx 1 :shape :v     :pos [-45 -10 25] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :v     :pos [-45 25 14]  :ori :prone :aspect :intensive :hold 150 :base-mode :vowel-board :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 8 :w 14 :id "speed" :hex #x030403044 :viseme "fast"
  (kf :idx 1 :shape :point :pos [-40 0 20]   :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :point :pos [20 -10 50]  :ori :outward :aspect :accelerative :hold 180 :nmf (nmf :brows "raised" :tilt "nod")))

(sign :g 8 :w 15 :id "explore" :hex #x050203041 :viseme "search"
  (kf :idx 1 :shape :v     :pos [25 -45 25]  :ori :outward :nmf (nmf :brows "raised"))
  (kf :idx 2 :shape :v     :pos [35 -20 65]  :ori :outward :aspect :durative :hold 200 :nmf (nmf :brows "raised" :tilt "nod")))
)

;; ===========================================================================
;; GROUP 09: CURRICULUM LEXICON PARITY SYNC (100% AST CORPUS COVERAGE)
;; ===========================================================================
(group :id 9 :label "CURRICULUM_LEXICON_SYNC"
(sign :g 9 :w 0 :id "bohr-model" :hex #x002040031 :viseme "bohr"
  (kf :idx 1 :shape :fist :pos [-15 5 22] :ori :inward :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [5 -5 30] :ori :prone :hold 140 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :point :pos [35 -15 40] :ori :prone :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 1 :id "kepler-law" :hex #x003040111 :viseme "kepler"
  (kf :idx 1 :shape :point :pos [-20 0 25] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [30 15 45] :ori :prone :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 2 :id "name" :hex #x005040231 :viseme "name"
  (kf :idx 1 :shape :v :pos [-15 -65 25] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [45 -65 32] :ori :outward :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 9 :w 3 :id "remember" :hex #x002040331 :viseme "remember"
  (kf :idx 1 :shape :fist :pos [25 -55 22] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [-15 10 25] :ori :lateral :aspect :standard :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 4 :id "forget" :hex #x001040431 :viseme "forget"
  (kf :idx 1 :shape :flat :pos [0 -60 25] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [45 -60 25] :ori :outward :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 9 :w 5 :id "need" :hex #x003040531 :viseme "need"
  (kf :idx 1 :shape :point :pos [20 5 30] :ori :inward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [20 28 30] :ori :prone :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 9 :w 6 :id "must" :hex #x003040641 :viseme "must"
  (kf :idx 1 :shape :point :pos [20 -10 30] :ori :outward :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [20 35 30] :ori :prone :aspect :standard :nmf (nmf :brows "neutral")))

(sign :g 9 :w 7 :id "pupil" :hex #x006040711 :viseme "student"
  (kf :idx 1 :shape :claw :pos [-40 20 15] :ori :prone :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [22 -52 22] :ori :inward :aspect :standard :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 8 :id "bed" :hex #x001040851 :viseme "bed"
  (kf :idx 1 :shape :flat :pos [35 -45 20] :ori :lateral :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [38 -42 22] :ori :lateral :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 9 :id "mum" :hex #x003040931 :viseme "Mum"
  (kf :idx 1 :shape :point :pos [18 -42 22] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [20 -40 22] :ori :inward :aspect :standard :hold 150 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 10 :id "dad" :hex #x003040A11 :viseme "Dad"
  (kf :idx 1 :shape :point :pos [-5 10 25] :ori :prone :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-5 8 26] :ori :prone :aspect :standard :hold 150 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 11 :id "home" :hex #x001040B31 :viseme "home"
  (kf :idx 1 :shape :flat :pos [0 -15 28] :ori :inward :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -12 28] :ori :inward :aspect :standard :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 12 :id "play" :hex #x001040C21 :viseme "play"
  (kf :idx 1 :shape :flat :pos [25 20 25] :ori :supine :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [35 15 30] :ori :supine :aspect :standard :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 13 :id "baby" :hex #x001040D21 :viseme "smile"
  (kf :idx 1 :shape :flat :pos [-20 12 24] :ori :supine :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-10 14 26] :ori :supine :aspect :standard :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 14 :id "boy" :hex #x004040E31 :viseme "boy"
  (kf :idx 1 :shape :c-shape :pos [4 -38 20] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [6 -34 32] :ori :inward :aspect :standard :hold 140 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 15 :id "girl" :hex #x003040F31 :viseme "girl"
  (kf :idx 1 :shape :point :pos [18 -56 18] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [14 -42 22] :ori :inward :aspect :standard :hold 140 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 16 :id "music" :hex #x001041011 :viseme "music"
  (kf :idx 1 :shape :flat :pos [-45 5 24] :ori :prone :hold 120 :base-mode :base-hold :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [10 2 28] :ori :prone :aspect :standard :hold 150 :base-mode :base-hold :nmf (nmf :brows "neutral")))

(sign :g 9 :w 17 :id "ball" :hex #x006041131 :viseme "round"
  (kf :idx 1 :shape :claw :pos [18 -4 28] :ori :inward :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [18 -14 30] :ori :inward :aspect :standard :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 18 :id "go" :hex #x003041231 :viseme "go"
  (kf :idx 1 :shape :point :pos [12 -15 22] :ori :inward :hold 100 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [12 -8 54] :ori :outward :aspect :standard :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 19 :id "night" :hex #x001041331 :viseme "night"
  (kf :idx 1 :shape :flat :pos [35 -25 26] :ori :inward :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-12 -8 24] :ori :inward :aspect :standard :hold 160 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 20 :id "rain" :hex #x00A041411 :viseme "rain"
  (kf :idx 1 :shape :spread :pos [24 -45 28] :ori :prone :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [24 15 28] :ori :prone :aspect :standard :hold 160 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 21 :id "star" :hex #x007041541 :viseme "star"
  (kf :idx 1 :shape :pinch :pos [32 -62 32] :ori :outward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [34 -66 34] :ori :outward :aspect :standard :hold 160 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 22 :id "altar" :hex #x001041611 :viseme "altar"
  (kf :idx 1 :shape :flat :pos [0 15 30] :ori :prone :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [35 15 30] :ori :prone :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :flat :pos [40 40 30] :ori :inward :aspect :standard :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 23 :id "priest" :hex #x007041731 :viseme "priest"
  (kf :idx 1 :shape :pinch :pos [15 -45 18] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :pinch :pos [-15 -45 18] :ori :inward :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 24 :id "mass" :hex #x004041831 :viseme "mass"
  (kf :idx 1 :shape :c-shape :pos [5 -50 32] :ori :inward :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [10 -20 28] :ori :outward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 25 :id "sacrament" :hex #x001041931 :viseme "sacrament"
  (kf :idx 1 :shape :flat :pos [-10 -5 20] :ori :inward :hold 140 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [15 20 35] :ori :prone :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 26 :id "spirit" :hex #x001041A11 :viseme "spirit"
  (kf :idx 1 :shape :flat-spread :pos [10 -70 35] :ori :prone :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [5 -10 25] :ori :inward :aspect :standard :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 27 :id "easter" :hex #x003041B41 :viseme "Easter"
  (kf :idx 1 :shape :point :pos [0 -30 25] :ori :outward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [18 -65 32] :ori :supine :aspect :standard :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 28 :id "catholic" :hex #x004041C31 :viseme "Catholic"
  (kf :idx 1 :shape :c-shape :pos [28 -30 25] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [-18 -25 25] :ori :inward :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 29 :id "bless" :hex #x003041D41 :viseme "bless"
  (kf :idx 1 :shape :point :pos [12 -35 32] :ori :outward :hold 140 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [15 10 42] :ori :prone :aspect :standard :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 30 :id "saint" :hex #x002041E31 :viseme "saint"
  (kf :idx 1 :shape :fist :pos [-18 -30 20] :ori :inward :hold 130 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [12 -80 25] :ori :prone :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 31 :id "station" :hex #x003041F11 :viseme "station"
  (kf :idx 1 :shape :point :pos [-35 -10 25] :ori :prone :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-42 20 14] :ori :prone :aspect :standard :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 32 :id "bread" :hex #x001042051 :viseme "bread"
  (kf :idx 1 :shape :flat :pos [-35 0 22] :ori :lateral :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-38 25 16] :ori :lateral :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 33 :id "wine" :hex #x00A042131 :viseme "wine"
  (kf :idx 1 :shape :spread :pos [26 -45 18] :ori :inward :hold 140 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [28 -42 18] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 34 :id "body" :hex #x001042231 :viseme "body"
  (kf :idx 1 :shape :flat :pos [0 -20 18] :ori :inward :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 30 18] :ori :inward :aspect :standard :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 35 :id "blood" :hex #x003042331 :viseme "blood"
  (kf :idx 1 :shape :point :pos [6 -48 16] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [10 15 25] :ori :prone :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 36 :id "divine" :hex #x001042431 :viseme "divine"
  (kf :idx 1 :shape :flat :pos [0 -10 22] :ori :inward :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [25 -75 35] :ori :supine :aspect :standard :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 37 :id "glory" :hex #x001042511 :viseme "glory"
  (kf :idx 1 :shape :flat :pos [-40 15 15] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [20 -70 35] :ori :supine :aspect :standard :hold 220 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 38 :id "king" :hex #x006042611 :viseme "king"
  (kf :idx 1 :shape :claw :pos [18 -85 22] :ori :prone :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [16 -72 20] :ori :prone :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 39 :id "life" :hex #x001042731 :viseme "life"
  (kf :idx 1 :shape :flat :pos [0 40 22] :ori :inward :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -15 25] :ori :inward :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 40 :id "death" :hex #x001042811 :viseme "die"
  (kf :idx 1 :shape :flat :pos [15 10 30] :ori :prone :hold 120 :base-mode :override :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [15 10 30] :ori :supine :aspect :standard :hold 200 :base-mode :override :nmf (nmf :brows "neutral")))

(sign :g 9 :w 41 :id "cell" :hex #x004042931 :viseme "cell"
  (kf :idx 1 :shape :c-shape :pos [8 -10 30] :ori :inward :hold 120 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [0 -5 30] :ori :inward :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 42 :id "leaf" :hex #x007042A51 :viseme "leaf"
  (kf :idx 1 :shape :pinch :pos [-30 -5 24] :ori :lateral :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -12 28] :ori :prone :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 43 :id "plant" :hex #x007042B21 :viseme "grow"
  (kf :idx 1 :shape :pinch :pos [-35 25 18] :ori :supine :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [-10 -35 30] :ori :supine :aspect :standard :hold 220 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 44 :id "gas" :hex #x007042C31 :viseme "gas"
  (kf :idx 1 :shape :pinch :pos [0 5 25] :ori :inward :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [40 -35 35] :ori :outward :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 45 :id "solid" :hex #x002042D11 :viseme "solid"
  (kf :idx 1 :shape :fist :pos [-35 5 25] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [-38 22 18] :ori :prone :aspect :standard :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 46 :id "heat" :hex #x006042E31 :viseme "f-mouth"
  (kf :idx 1 :shape :claw :pos [10 -45 16] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [22 -20 35] :ori :outward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 47 :id "oxygen" :hex #x007042F41 :viseme "round"
  (kf :idx 1 :shape :pinch :pos [10 -42 22] :ori :outward :hold 140 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -18 20] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 48 :id "carbon" :hex #x004043051 :viseme "carbon"
  (kf :idx 1 :shape :c-shape :pos [15 -20 28] :ori :lateral :hold 130 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [18 -15 35] :ori :lateral :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 49 :id "graph" :hex #x003043141 :viseme "graph"
  (kf :idx 1 :shape :point-l :pos [-35 0 25] :ori :outward :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [15 -30 28] :ori :outward :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 50 :id "curve" :hex #x001043251 :viseme "curve"
  (kf :idx 1 :shape :flat :pos [-25 15 26] :ori :lateral :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [8 -35 30] :ori :lateral :hold 130 :nmf (nmf :brows "neutral"))
  (kf :idx 3 :shape :flat :pos [35 15 26] :ori :lateral :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 51 :id "vertical" :hex #x001043351 :viseme "vertical"
  (kf :idx 1 :shape :flat :pos [12 -50 25] :ori :lateral :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [12 25 25] :ori :lateral :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 52 :id "horizontal" :hex #x001043411 :viseme "horizontal"
  (kf :idx 1 :shape :flat :pos [-28 5 28] :ori :prone :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [32 5 28] :ori :prone :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 53 :id "vector" :hex #x003043511 :viseme "vector"
  (kf :idx 1 :shape :point :pos [-30 15 20] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [25 -25 45] :ori :outward :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 54 :id "equation" :hex #x001043621 :viseme "equation"
  (kf :idx 1 :shape :flat :pos [15 15 30] :ori :supine :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [15 20 30] :ori :supine :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 55 :id "word" :hex #x007043751 :viseme "word"
  (kf :idx 1 :shape :pinch :pos [-32 -6 24] :ori :lateral :hold 120 :base-mode :override :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :pinch :pos [-18 -10 30] :ori :lateral :aspect :standard :hold 180 :base-mode :override :nmf (nmf :brows "neutral")))

(sign :g 9 :w 56 :id "sound" :hex #x003043831 :viseme "sound"
  (kf :idx 1 :shape :point :pos [35 -55 15] :ori :inward :hold 130 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [25 -15 38] :ori :outward :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 57 :id "sign" :hex #x001043931 :viseme "sign"
  (kf :idx 1 :shape :flat :pos [12 -10 28] :ori :inward :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [8 -18 28] :ori :inward :aspect :standard :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 58 :id "table" :hex #x001043A11 :viseme "table"
  (kf :idx 1 :shape :flat :pos [-30 15 24] :ori :prone :hold 130 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-30 20 24] :ori :prone :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 59 :id "red" :hex #x003043B31 :viseme "red"
  (kf :idx 1 :shape :point :pos [5 -48 16] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [5 -38 16] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 60 :id "green" :hex #x001043C21 :viseme "green"
  (kf :idx 1 :shape :flat-spread :pos [-45 30 15] :ori :supine :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat-spread :pos [-35 15 18] :ori :supine :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 61 :id "pure" :hex #x001043D11 :viseme "pure"
  (kf :idx 1 :shape :flat :pos [-40 12 16] :ori :prone :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-15 5 35] :ori :prone :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 62 :id "day" :hex #x001043E31 :viseme "day"
  (kf :idx 1 :shape :flat :pos [-25 10 26] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [30 10 26] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 63 :id "sunday" :hex #x001043F41 :viseme "Sunday"
  (kf :idx 1 :shape :flat :pos [12 -15 28] :ori :outward :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -10 26] :ori :inward :aspect :standard :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 64 :id "we" :hex #x003044031 :viseme "we"
  (kf :idx 1 :shape :point :pos [15 -25 18] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-15 -25 18] :ori :inward :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 65 :id "from" :hex #x003044111 :viseme "from"
  (kf :idx 1 :shape :point :pos [-30 0 28] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [10 -10 20] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 66 :id "into" :hex #x001044211 :viseme "into"
  (kf :idx 1 :shape :flat :pos [-30 -15 25] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-30 20 20] :ori :prone :aspect :standard :hold 190 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 67 :id "through" :hex #x001044351 :viseme "through"
  (kf :idx 1 :shape :flat :pos [-35 10 22] :ori :lateral :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-20 5 40] :ori :lateral :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 68 :id "under" :hex #x001044421 :viseme "under"
  (kf :idx 1 :shape :flat :pos [-35 25 20] :ori :supine :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-30 28 32] :ori :supine :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 69 :id "fall" :hex #x005044511 :viseme "fall"
  (kf :idx 1 :shape :v :pos [-35 -10 25] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [-38 22 15] :ori :supine :aspect :standard :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 70 :id "first" :hex #x009044651 :viseme "first"
  (kf :idx 1 :shape :thumb-up :pos [12 -20 25] :ori :lateral :hold 120 :base-mode :override :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :thumb-up :pos [15 -18 32] :ori :outward :aspect :standard :hold 180 :base-mode :override :nmf (nmf :brows "neutral")))

(sign :g 9 :w 71 :id "second" :hex #x005044731 :viseme "second"
  (kf :idx 1 :shape :v :pos [12 -20 25] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [15 -18 32] :ori :outward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 72 :id "third" :hex #x00A044831 :viseme "third"
  (kf :idx 1 :shape :spread :pos [12 -20 25] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [15 -18 32] :ori :outward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 73 :id "one" :hex #x003044931 :viseme "one"
  (kf :idx 1 :shape :point :pos [12 -10 22] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [15 -30 25] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 74 :id "two" :hex #x005044A31 :viseme "two"
  (kf :idx 1 :shape :v :pos [12 -10 22] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :v :pos [15 -30 25] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 75 :id "three" :hex #x00A044B31 :viseme "three"
  (kf :idx 1 :shape :spread :pos [12 -10 22] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [15 -30 25] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 76 :id "his" :hex #x001044C41 :viseme "his"
  (kf :idx 1 :shape :flat :pos [20 -5 25] :ori :outward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [35 -10 35] :ori :outward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 77 :id "my" :hex #x001044D31 :viseme "my"
  (kf :idx 1 :shape :flat :pos [0 -15 26] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -20 18] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 78 :id "your" :hex #x001044E41 :viseme "your"
  (kf :idx 1 :shape :flat :pos [8 -5 28] :ori :outward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [10 -10 42] :ori :outward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 79 :id "hand" :hex #x001044F11 :viseme "hand"
  (kf :idx 1 :shape :flat :pos [-30 0 28] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-30 10 24] :ori :prone :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 80 :id "hold" :hex #x006045031 :viseme "hold"
  (kf :idx 1 :shape :claw :pos [12 -5 32] :ori :inward :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [12 0 28] :ori :inward :aspect :standard :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 81 :id "real" :hex #x003045151 :viseme "true"
  (kf :idx 1 :shape :point :pos [5 -45 16] :ori :lateral :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [10 -35 35] :ori :lateral :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 82 :id "act" :hex #x006045211 :viseme "action"
  (kf :idx 1 :shape :claw :pos [-20 15 28] :ori :prone :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :claw :pos [25 15 28] :ori :prone :aspect :standard :hold 180 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 83 :id "times" :hex #x003045331 :viseme "times"
  (kf :idx 1 :shape :point :pos [12 -5 25] :ori :inward :hold 110 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [0 -10 28] :ori :inward :aspect :standard :hold 200 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 84 :id "bishop" :hex #x001045431 :viseme "bishop"
  (kf :idx 1 :shape :flat :pos [0 -95 22] :ori :inward :hold 140 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [8 -45 16] :ori :inward :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 85 :id "commandment" :hex #x001045541 :viseme "law"
  (kf :idx 1 :shape :flat :pos [-30 -15 24] :ori :outward :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-30 15 24] :ori :outward :aspect :standard :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 86 :id "baptism" :hex #x004045621 :viseme "baptism"
  (kf :idx 1 :shape :c-shape :pos [10 15 28] :ori :supine :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :c-shape :pos [12 -15 32] :ori :prone :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 87 :id "adoration" :hex #x001045741 :viseme "adore"
  (kf :idx 1 :shape :flat :pos [15 -45 32] :ori :outward :hold 150 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -10 25] :ori :inward :aspect :standard :hold 220 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 88 :id "anointing" :hex #x003045831 :viseme "anoint"
  (kf :idx 1 :shape :point :pos [0 -65 18] :ori :inward :hold 130 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [0 -50 18] :ori :inward :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 89 :id "slide" :hex #x001045911 :viseme "slide"
  (kf :idx 1 :shape :flat :pos [-45 15 18] :ori :prone :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-15 10 38] :ori :prone :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 90 :id "golden" :hex #x003045A31 :viseme "gold"
  (kf :idx 1 :shape :point :pos [35 -55 15] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [20 -15 32] :ori :supine :aspect :standard :hold 200 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 91 :id "faith" :hex #x003045B31 :viseme "faith"
  (kf :idx 1 :shape :point :pos [20 -65 18] :ori :inward :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [-30 10 22] :ori :prone :aspect :standard :hold 200 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 92 :id "white" :hex #x001045C31 :viseme "white"
  (kf :idx 1 :shape :flat :pos [0 -20 20] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [0 -40 20] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 93 :id "stone" :hex #x002045D11 :viseme "stone"
  (kf :idx 1 :shape :fist :pos [10 -25 16] :ori :prone :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [10 -38 16] :ori :prone :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 94 :id "lamp" :hex #x007045E21 :viseme "lamp"
  (kf :idx 1 :shape :pinch :pos [10 -25 28] :ori :supine :hold 120 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :spread :pos [12 -45 32] :ori :supine :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 95 :id "balance" :hex #x001045F21 :viseme "balance"
  (kf :idx 1 :shape :flat :pos [15 10 30] :ori :supine :hold 130 :base-mode :mirror :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [15 15 30] :ori :supine :aspect :standard :hold 190 :base-mode :mirror :nmf (nmf :brows "neutral")))

(sign :g 9 :w 96 :id "center" :hex #x006046011 :viseme "center"
  (kf :idx 1 :shape :claw :pos [-30 -5 25] :ori :prone :hold 120 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [-35 15 18] :ori :prone :aspect :standard :hold 190 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

(sign :g 9 :w 97 :id "make" :hex #x002046111 :viseme "make"
  (kf :idx 1 :shape :fist :pos [-32 4 24] :ori :prone :hold 120 :base-mode :override :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :fist :pos [-20 10 28] :ori :inward :aspect :standard :hold 180 :base-mode :override :nmf (nmf :brows "neutral")))

(sign :g 9 :w 98 :id "out" :hex #x001046231 :viseme "out"
  (kf :idx 1 :shape :flat :pos [-30 20 20] :ori :inward :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [10 -20 35] :ori :outward :aspect :standard :hold 190 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 99 :id "up" :hex #x003046331 :viseme "up"
  (kf :idx 1 :shape :point :pos [15 -30 25] :ori :inward :hold 110 :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :point :pos [15 -70 25] :ori :inward :aspect :standard :hold 180 :nmf (nmf :brows "neutral")))

(sign :g 9 :w 100 :id "base" :hex #x001046421 :viseme "base"
  (kf :idx 1 :shape :flat :pos [-35 40 20] :ori :supine :hold 110 :base-mode :vowel-board :nmf (nmf :brows "neutral"))
  (kf :idx 2 :shape :flat :pos [-35 25 20] :ori :supine :aspect :standard :hold 180 :base-mode :vowel-board :nmf (nmf :brows "neutral")))

;; Group 10: Makaton Everyday Core Expansion (59 UK BSL signs — 100% parity with bsl-signs.ast)
(sign :g 10 :w 1 :id "blue" :hex #x001050111 :viseme "blue" (kf :idx 1 :shape :flat-closed :pos [-28 22 24] :ori :prone :hold 100 :base-mode :vowel-board) (kf :idx 2 :shape :flat-closed :pos [-16 18 28] :ori :prone :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 2 :id "yellow" :hex #x003050211 :viseme "yellow" (kf :idx 1 :shape :point :pos [-24 14 26] :ori :prone :hold 100 :base-mode :vowel-board) (kf :idx 2 :shape :point :pos [-10 18 34] :ori :prone :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 3 :id "orange" :hex #x007050331 :viseme "orange" (kf :idx 1 :shape :c-shape :pos [28 -44 28] :ori :inward :hold 95) (kf :idx 2 :shape :fist :pos [26 -42 26] :ori :inward :hold 170))
(sign :g 10 :w 4 :id "black" :hex #x002050431 :viseme "black" (kf :idx 1 :shape :fist :pos [24 -52 22] :ori :inward :hold 95) (kf :idx 2 :shape :fist :pos [22 -28 24] :ori :inward :hold 170))
(sign :g 10 :w 5 :id "pink" :hex #x003050531 :viseme "pink" (kf :idx 1 :shape :point :pos [22 -52 22] :ori :inward :hold 95) (kf :idx 2 :shape :point :pos [18 -32 24] :ori :inward :hold 170))
(sign :g 10 :w 6 :id "purple" :hex #x008050651 :viseme "purple" (kf :idx 1 :shape :pinch :pos [4 -4 30] :ori :lateral :hold 95 :base-mode :override) (kf :idx 2 :shape :pinch :pos [-12 -4 28] :ori :lateral :hold 170 :base-mode :override))
(sign :g 10 :w 7 :id "brown" :hex #x001050731 :viseme "brown" (kf :idx 1 :shape :flat-closed :pos [-32 26 24] :ori :inward :hold 95 :base-mode :vowel-board) (kf :idx 2 :shape :flat-closed :pos [-16 10 28] :ori :inward :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 8 :id "dog" :hex #x006050811 :viseme "dog" (kf :idx 1 :shape :claw :pos [22 4 32] :ori :prone :hold 90 :base-mode :mirror) (kf :idx 2 :shape :claw :pos [22 24 36] :ori :prone :hold 170 :base-mode :mirror))
(sign :g 10 :w 9 :id "cat" :hex #x00A050931 :viseme "cat" (kf :idx 1 :shape :spread :pos [14 -44 24] :ori :inward :hold 90 :base-mode :mirror) (kf :idx 2 :shape :spread :pos [48 -42 32] :ori :inward :hold 170 :base-mode :mirror))
(sign :g 10 :w 10 :id "bird" :hex #x008050A41 :viseme "bird" (kf :idx 1 :shape :point-l :pos [8 -48 32] :ori :outward :hold 90) (kf :idx 2 :shape :pinch :pos [8 -48 36] :ori :outward :hold 170))
(sign :g 10 :w 11 :id "fish" :hex #x001050B51 :viseme "fish" (kf :idx 1 :shape :flat-closed :pos [8 10 34] :ori :lateral :hold 90) (kf :idx 2 :shape :flat-closed :pos [28 8 52] :ori :lateral :hold 170))
(sign :g 10 :w 12 :id "frog" :hex #x005050C11 :viseme "frog" (kf :idx 1 :shape :fist :pos [6 -26 24] :ori :prone :hold 90) (kf :idx 2 :shape :v :pos [12 -24 40] :ori :prone :hold 170))
(sign :g 10 :w 13 :id "duck" :hex #x007050D11 :viseme "duck" (kf :idx 1 :shape :c-shape :pos [8 -40 34] :ori :prone :hold 90) (kf :idx 2 :shape :flat-closed :pos [8 -40 38] :ori :prone :hold 170))
(sign :g 10 :w 14 :id "horse" :hex #x002050E51 :viseme "horse" (kf :idx 1 :shape :fist :pos [22 10 26] :ori :lateral :hold 90 :base-mode :mirror) (kf :idx 2 :shape :fist :pos [24 -2 40] :ori :lateral :hold 170 :base-mode :mirror))
(sign :g 10 :w 15 :id "cow" :hex #x007050F41 :viseme "cow" (kf :idx 1 :shape :point :pos [28 -78 22] :ori :outward :hold 95 :base-mode :mirror) (kf :idx 2 :shape :c-shape :pos [48 -96 28] :ori :outward :hold 175 :base-mode :mirror))
(sign :g 10 :w 16 :id "sheep" :hex #x005051011 :viseme "sheep" (kf :idx 1 :shape :v :pos [-12 6 30] :ori :prone :hold 90 :base-mode :vowel-board) (kf :idx 2 :shape :flat-closed :pos [-24 18 28] :ori :prone :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 17 :id "pig" :hex #x002051131 :viseme "pig" (kf :idx 1 :shape :fist :pos [4 -50 28] :ori :inward :hold 90) (kf :idx 2 :shape :fist :pos [12 -46 34] :ori :inward :hold 170))
(sign :g 10 :w 18 :id "head" :hex #x001051231 :viseme "head" (kf :idx 1 :shape :flat-closed :pos [24 -84 22] :ori :inward :hold 95) (kf :idx 2 :shape :flat-closed :pos [32 -66 24] :ori :inward :hold 170))
(sign :g 10 :w 19 :id "eye" :hex #x003051331 :viseme "eye" (kf :idx 1 :shape :point :pos [24 -62 30] :ori :inward :hold 90) (kf :idx 2 :shape :point :pos [16 -62 22] :ori :inward :hold 170))
(sign :g 10 :w 20 :id "ear" :hex #x008051451 :viseme "ear" (kf :idx 1 :shape :pinch :pos [42 -58 24] :ori :lateral :hold 90) (kf :idx 2 :shape :pinch :pos [34 -56 18] :ori :lateral :hold 170))
(sign :g 10 :w 21 :id "nose" :hex #x003051531 :viseme "nose" (kf :idx 1 :shape :point :pos [10 -50 32] :ori :inward :hold 90) (kf :idx 2 :shape :point :pos [2 -50 22] :ori :inward :hold 170))
(sign :g 10 :w 22 :id "mouth" :hex #x003051631 :viseme "mouth" (kf :idx 1 :shape :point :pos [-6 -42 24] :ori :inward :hold 90) (kf :idx 2 :shape :point :pos [12 -42 24] :ori :inward :hold 170))
(sign :g 10 :w 23 :id "heart" :hex #x001051731 :viseme "heart" (kf :idx 1 :shape :flat-closed :pos [-10 4 28] :ori :inward :hold 90) (kf :idx 2 :shape :flat-closed :pos [-14 6 18] :ori :inward :hold 170))
(sign :g 10 :w 24 :id "foot" :hex #x003051811 :viseme "foot" (kf :idx 1 :shape :point :pos [18 28 32] :ori :prone :hold 90) (kf :idx 2 :shape :point :pos [18 50 32] :ori :prone :hold 170))
(sign :g 10 :w 25 :id "angry" :hex #x006051931 :viseme "angry" (kf :idx 1 :shape :claw :pos [10 26 24] :ori :inward :hold 90) (kf :idx 2 :shape :claw :pos [10 -10 34] :ori :inward :hold 180))
(sign :g 10 :w 26 :id "scared" :hex #x00A051A41 :viseme "scared" (kf :idx 1 :shape :spread :pos [28 6 42] :ori :outward :hold 85 :base-mode :mirror) (kf :idx 2 :shape :claw :pos [12 8 22] :ori :inward :hold 180 :base-mode :mirror))
(sign :g 10 :w 27 :id "tired" :hex #x006051B31 :viseme "tired" (kf :idx 1 :shape :claw :pos [16 -4 18] :ori :inward :hold 110 :base-mode :mirror) (kf :idx 2 :shape :claw :pos [16 28 22] :ori :prone :hold 190 :base-mode :mirror))
(sign :g 10 :w 28 :id "excited" :hex #x00A051C31 :viseme "excited" (kf :idx 1 :shape :spread :pos [18 -6 32] :ori :inward :hold 85 :base-mode :mirror) (kf :idx 2 :shape :spread :pos [22 14 38] :ori :supine :hold 170 :base-mode :mirror))
(sign :g 10 :w 29 :id "hungry" :hex #x001051D31 :viseme "hungry" (kf :idx 1 :shape :flat-closed :pos [4 28 20] :ori :inward :hold 95) (kf :idx 2 :shape :flat-closed :pos [-8 42 22] :ori :inward :hold 170))
(sign :g 10 :w 30 :id "hurt" :hex #x003051E31 :viseme "hurt" (kf :idx 1 :shape :point :pos [14 8 34] :ori :inward :hold 90 :base-mode :mirror) (kf :idx 2 :shape :point :pos [4 12 32] :ori :prone :hold 175 :base-mode :mirror))
(sign :g 10 :w 31 :id "sick" :hex #x001051F31 :viseme "sick" (kf :idx 1 :shape :flat-closed :pos [16 -76 28] :ori :inward :hold 95 :base-mode :override) (kf :idx 2 :shape :flat-closed :pos [4 -80 20] :ori :inward :hold 180 :base-mode :override))
(sign :g 10 :w 32 :id "quiet" :hex #x003052051 :viseme "quiet" (kf :idx 1 :shape :point :pos [2 -42 22] :ori :lateral :hold 100) (kf :idx 2 :shape :flat-closed :pos [26 22 32] :ori :prone :hold 170 :base-mode :mirror))
(sign :g 10 :w 33 :id "loud" :hex #x00A052141 :viseme "loud" (kf :idx 1 :shape :point :pos [34 -56 20] :ori :inward :hold 90) (kf :idx 2 :shape :spread :pos [48 2 44] :ori :outward :hold 175 :base-mode :mirror))
(sign :g 10 :w 34 :id "dirty" :hex #x006052211 :viseme "dirty" (kf :idx 1 :shape :spread :pos [6 -26 26] :ori :prone :hold 90) (kf :idx 2 :shape :claw :pos [8 -24 32] :ori :prone :hold 170))
(sign :g 10 :w 35 :id "apple" :hex #x007052331 :viseme "apple" (kf :idx 1 :shape :c-shape :pos [14 -36 32] :ori :inward :hold 90) (kf :idx 2 :shape :claw :pos [4 -40 24] :ori :lateral :hold 170))
(sign :g 10 :w 36 :id "milk" :hex #x002052451 :viseme "milk" (kf :idx 1 :shape :fist :pos [22 18 32] :ori :lateral :hold 95 :base-mode :override) (kf :idx 2 :shape :fist :pos [22 2 32] :ori :lateral :hold 165 :base-mode :override))
(sign :g 10 :w 37 :id "cake" :hex #x006052511 :viseme "cake" (kf :idx 1 :shape :claw :pos [-14 18 28] :ori :prone :hold 90 :base-mode :vowel-board) (kf :idx 2 :shape :claw :pos [-12 -6 30] :ori :prone :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 38 :id "biscuit" :hex #x008052631 :viseme "biscuit" (kf :idx 1 :shape :pinch :pos [-28 24 26] :ori :inward :hold 90 :base-mode :vowel-board) (kf :idx 2 :shape :pinch :pos [-36 32 22] :ori :inward :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 39 :id "chair" :hex #x001052711 :viseme "chair" (kf :idx 1 :shape :flat-closed :pos [22 10 34] :ori :prone :hold 85 :base-mode :mirror) (kf :idx 2 :shape :flat-closed :pos [22 26 34] :ori :prone :hold 170 :base-mode :mirror))
(sign :g 10 :w 40 :id "coat" :hex #x009052831 :viseme "coat" (kf :idx 1 :shape :thumb-up :pos [24 -10 22] :ori :inward :hold 90 :base-mode :mirror) (kf :idx 2 :shape :thumb-up :pos [20 26 24] :ori :inward :hold 170 :base-mode :mirror))
(sign :g 10 :w 41 :id "shoe" :hex #x002052911 :viseme "shoe" (kf :idx 1 :shape :fist :pos [24 16 34] :ori :prone :hold 85 :base-mode :mirror) (kf :idx 2 :shape :fist :pos [4 16 34] :ori :prone :hold 170 :base-mode :mirror))
(sign :g 10 :w 42 :id "hat" :hex #x001052A11 :viseme "hat" (kf :idx 1 :shape :flat-closed :pos [8 -100 24] :ori :prone :hold 90) (kf :idx 2 :shape :flat-closed :pos [6 -88 22] :ori :prone :hold 170))
(sign :g 10 :w 43 :id "car" :hex #x002052B31 :viseme "car" (kf :idx 1 :shape :fist :pos [22 18 34] :ori :inward :hold 95 :base-mode :override) (kf :idx 2 :shape :fist :pos [22 2 34] :ori :inward :hold 165 :base-mode :override))
(sign :g 10 :w 44 :id "bus" :hex #x002052C11 :viseme "bus" (kf :idx 1 :shape :fist :pos [34 20 38] :ori :prone :hold 95 :base-mode :override) (kf :idx 2 :shape :fist :pos [34 4 38] :ori :prone :hold 165 :base-mode :override))
(sign :g 10 :w 45 :id "tree" :hex #x00A052D41 :viseme "tree" (kf :idx 1 :shape :spread :pos [12 -42 32] :ori :outward :hold 95 :base-mode :vowel-board) (kf :idx 2 :shape :spread :pos [22 -42 34] :ori :inward :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 46 :id "flower" :hex #x008052E21 :viseme "flower" (kf :idx 1 :shape :pinch :pos [6 -46 26] :ori :supine :hold 95) (kf :idx 2 :shape :spread :pos [18 -40 36] :ori :supine :hold 170))
(sign :g 10 :w 47 :id "toy" :hex #x008052F41 :viseme "toy" (kf :idx 1 :shape :pinch :pos [20 8 32] :ori :outward :hold 90 :base-mode :mirror) (kf :idx 2 :shape :pinch :pos [32 2 42] :ori :outward :hold 170 :base-mode :mirror))
(sign :g 10 :w 48 :id "come" :hex #x003053031 :viseme "come" (kf :idx 1 :shape :point :pos [22 4 50] :ori :inward :hold 85) (kf :idx 2 :shape :point :pos [12 6 22] :ori :inward :hold 170))
(sign :g 10 :w 49 :id "run" :hex #x002053151 :viseme "run" (kf :idx 1 :shape :fist :pos [28 4 42] :ori :lateral :hold 85 :base-mode :override) (kf :idx 2 :shape :fist :pos [28 18 22] :ori :lateral :hold 160 :base-mode :override))
(sign :g 10 :w 50 :id "jump" :hex #x005053211 :viseme "jump" (kf :idx 1 :shape :v :pos [-14 18 28] :ori :prone :hold 80 :base-mode :vowel-board) (kf :idx 2 :shape :v :pos [-10 -22 34] :ori :prone :hold 95 :base-mode :vowel-board))
(sign :g 10 :w 51 :id "open" :hex #x001053341 :viseme "open" (kf :idx 1 :shape :flat-closed :pos [4 8 34] :ori :prone :hold 85 :base-mode :mirror) (kf :idx 2 :shape :flat-closed :pos [44 6 38] :ori :outward :hold 170 :base-mode :mirror))
(sign :g 10 :w 52 :id "close" :hex #x001053411 :viseme "close" (kf :idx 1 :shape :flat-closed :pos [44 6 38] :ori :outward :hold 85 :base-mode :mirror) (kf :idx 2 :shape :flat-closed :pos [4 8 34] :ori :prone :hold 170 :base-mode :mirror))
(sign :g 10 :w 53 :id "take" :hex #x002053531 :viseme "take" (kf :idx 1 :shape :spread :pos [22 6 52] :ori :prone :hold 85) (kf :idx 2 :shape :fist :pos [12 10 24] :ori :inward :hold 170))
(sign :g 10 :w 54 :id "share" :hex #x001053651 :viseme "share" (kf :idx 1 :shape :flat-closed :pos [-20 14 26] :ori :lateral :hold 90 :base-mode :vowel-board) (kf :idx 2 :shape :flat-closed :pos [8 16 32] :ori :lateral :hold 170 :base-mode :vowel-board))
(sign :g 10 :w 55 :id "turn" :hex #x001053731 :viseme "turn" (kf :idx 1 :shape :flat-closed :pos [20 4 40] :ori :outward :hold 90) (kf :idx 2 :shape :flat-closed :pos [14 6 24] :ori :inward :hold 170))
(sign :g 10 :w 56 :id "cold" :hex #x002053851 :viseme "cold" (kf :idx 1 :shape :fist :pos [28 12 24] :ori :lateral :hold 85 :base-mode :mirror) (kf :idx 2 :shape :fist :pos [14 12 24] :ori :lateral :hold 170 :base-mode :mirror))
(sign :g 10 :w 57 :id "wind" :hex #x00A053951 :viseme "wind" (kf :idx 1 :shape :spread :pos [-12 -8 34] :ori :lateral :hold 90 :base-mode :mirror) (kf :idx 2 :shape :spread :pos [44 -8 38] :ori :lateral :hold 175 :base-mode :mirror))
(sign :g 10 :w 58 :id "snow" :hex #x00A053A11 :viseme "snow" (kf :idx 1 :shape :spread :pos [24 -52 34] :ori :prone :hold 95 :base-mode :mirror) (kf :idx 2 :shape :spread :pos [32 10 38] :ori :prone :hold 180 :base-mode :mirror))
(sign :g 10 :w 59 :id "cloud" :hex #x006053B31 :viseme "cloud" (kf :idx 1 :shape :claw :pos [8 -62 32] :ori :inward :hold 95 :base-mode :mirror) (kf :idx 2 :shape :claw :pos [44 -58 34] :ori :inward :hold 175 :base-mode :mirror))

)
