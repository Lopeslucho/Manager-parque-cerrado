import duckdb,time
c=duckdb.connect()
try:
    c.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;"); print('ext ok')
except Exception as e: print('EXT',str(e)[:400])
