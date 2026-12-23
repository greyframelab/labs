# evalúa una forma en una rejilla
import numpy as np,subprocess
def sdf(ty,b,h):
    r=subprocess.run(['./campo_sdf',str(ty),*[f'{x:.5f}' for x in b],f'{h:.6f}'],capture_output=True).stdout; n=np.frombuffer(r[:12],np.int32); return np.frombuffer(r[12:],np.float32).reshape(n).copy()
