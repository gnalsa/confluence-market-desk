import unittest,tempfile
from unittest.mock import patch
from pathlib import Path
from langgraph.checkpoint.memory import InMemorySaver
import newsroom as n
class Studio(unittest.TestCase):
 def setUp(self):
  t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup)
  p=patch.object(n,'RUNS',Path(t.name));p.start();self.addCleanup(p.stop)
  self.graph=n.graph(InMemorySaver())
  self.cfg={'configurable':{'thread_id':'test'}}
  self.s=dict(job='demo',model='',mode='draft',revision=0,reviews=[],source=n.input_for('NQ'))
 def test_gates(self):
  state=self.graph.invoke(self.s,self.cfg)
  self.assertEqual(self.graph.get_state(self.cfg).next,('desk',))
  state=self.graph.invoke(n.Command(resume=state['tag']),self.cfg)
  self.assertEqual(self.graph.get_state(self.cfg).next,('audio',))
  self.assertFalse((n.folder(state)/'wide.mp4').exists())
 def test_bad_source(self):
  a=self.s['source'];a['bars'][-1][2]=0
  with self.assertRaises(ValueError):n.analyze(a)
 def test_loop(self):
  self.s['model']='fixture'
  with patch.object(n,'llm',side_effect=[{'pitch':'Why?'},{'lines':[]},{'lines':[]},{'lines':[]}]):
   s=self.graph.invoke(self.s,self.cfg)
  self.assertEqual(s['status'],'needs revision')
  self.assertEqual(s['revision'],3)
 def test_revision(self):
  self.s['model']='fixture'
  lines=[v[1] for v in n.outline(n.analyze(self.s['source']),'Why the change?')]
  with patch.object(n,'llm',side_effect=[{'pitch':'Why the change?'},{'lines':lines},{'pass':False,'notes':'Review'},{'lines':lines},{'pass':True}]):
   s=self.graph.invoke(self.s,self.cfg)
  self.assertEqual(s['revision'],2)
  self.assertEqual(self.graph.get_state(self.cfg).next,('desk',))
if __name__=='__main__':unittest.main()
