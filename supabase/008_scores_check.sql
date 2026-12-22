-- Am 22.12.2026 ausgeführt: Spieleliste der Tabelle scores an submit_score angeglichen, dazu 'meme'.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.submit_score(text,integer)'::regprocedure);
  if position('''meme''' in d) = 0 then execute replace(d, '''rudelnacht''])', '''rudelnacht'',''meme''])'); end if;
end $$;
alter table public.scores drop constraint if exists scores_game_check;
alter table public.scores add constraint scores_game_check check (game = any (array['tetris','snake','breakout','flap','reaction','blocks','match3','g2048','lights','slide','memory','mines','simon','chess','connect4','whack','tapdot','catch','dodge','jump','stack','pong','invaders','balloon','fruit','orbit','gravity','rhythm','knife','cps','aim','stopwatch','maze','lunar','darts','stroop','mathrush','odd','schulte','memgrid','scramble','hangman','compare','quiz','countdots','tictactoe','nim','watersort','flood','hanoi','mastermind','higherlower','pig','rps','sudoku4','typing','arrows','chain','pump','tunnel','guess','popstar','wordle','estimate','colormix','uno','c4net','blitz','sudoku','maumau','blackjack','quizroyale','reversi','tttnet','boxes','lichter','estate','kritzel','schlund','rudelnacht','meme']));
